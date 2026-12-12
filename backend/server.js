require('dotenv').config();

const http = require('node:http');
const mongoose = require('mongoose');
const app = require('./src/app');
const { initializeSocketServer } = require('./src/sockets/socketServer');
const { startTeamChangeStream } = require('./src/watchers/teamChangeStream');
const {
  startMatchSimulator,
  stopMatchSimulator,
} = require('./src/simulators/matchSimulator');

let runtime;

function closeHttpServer(server) {
  if (!server || !server.listening) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

function closeSocketServer(socketServer) {
  return new Promise((resolve, reject) => {
    try {
      socketServer.close((error) => (error ? reject(error) : resolve()));
    } catch (error) {
      reject(error);
    }
  });
}

async function cleanupResources(resources) {
  const errors = [];

  if (resources.simulatorStarted) {
    try {
      await stopMatchSimulator();
    } catch (error) {
      errors.push(error);
    }
  }

  if (resources.watcher) {
    try {
      await resources.watcher.stop();
    } catch (error) {
      errors.push(error);
    }
  }

  if (resources.socketServer) {
    try {
      await closeSocketServer(resources.socketServer);
    } catch (error) {
      errors.push(error);
      try {
        await closeHttpServer(resources.httpServer);
      } catch (closeError) {
        errors.push(closeError);
      }
    }
  } else {
    try {
      await closeHttpServer(resources.httpServer);
    } catch (error) {
      errors.push(error);
    }
  }

  if (resources.mongoConnected) {
    try {
      await mongoose.disconnect();
    } catch (error) {
      errors.push(error);
    }
  }

  return errors;
}

async function startServer() {
  if (runtime) {
    return runtime;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is not configured.');
  }

  const resources = {
    httpServer: null,
    socketServer: null,
    watcher: null,
    simulatorStarted: false,
    mongoConnected: false,
  };

  try {
    await mongoose.connect(mongoUri);
    resources.mongoConnected = true;

    resources.httpServer = http.createServer(app);
    resources.socketServer = initializeSocketServer(resources.httpServer);
    resources.watcher = startTeamChangeStream(resources.socketServer);

    const port = process.env.PORT ? Number(process.env.PORT) : 5000;
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new Error('PORT must be a valid TCP port number.');
    }

    await new Promise((resolve, reject) => {
      const onError = (error) => {
        resources.httpServer.removeListener('listening', onListening);
        reject(error);
      };
      const onListening = () => {
        resources.httpServer.removeListener('error', onError);
        resolve();
      };

      resources.httpServer.once('error', onError);
      resources.httpServer.once('listening', onListening);
      resources.httpServer.listen(port, '0.0.0.0');
    });

    runtime = resources;
    resources.simulatorStarted = true;
    try {
      await startMatchSimulator(resources.socketServer);
    } catch (error) {
      resources.simulatorStarted = false;
      console.error(
        'Match simulator failed to start; API server will continue:',
        error
      );
      try {
        await stopMatchSimulator();
      } catch (stopError) {
        console.error('Unable to clean up failed match simulator:', stopError);
      }
    }

    const address = resources.httpServer.address();
    console.log(`Server listening on port ${address.port}.`);
    return runtime;
  } catch (error) {
    const cleanupErrors = await cleanupResources(resources);
    for (const cleanupError of cleanupErrors) {
      console.error('Startup cleanup failed:', cleanupError);
    }
    throw error;
  }
}

async function shutdown() {
  if (!runtime) {
    return;
  }

  const resources = runtime;
  runtime = null;
  const errors = await cleanupResources(resources);
  if (errors.length > 0) {
    throw errors[0];
  }
  console.log('Server shut down cleanly.');
}

function registerShutdownHandlers() {
  let shuttingDown = false;
  const handleSignal = (signal) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(`${signal} received; shutting down.`);
    shutdown().catch((error) => {
      console.error('Graceful shutdown failed:', error);
      process.exitCode = 1;
    });
  };

  process.once('SIGINT', () => handleSignal('SIGINT'));
  process.once('SIGTERM', () => handleSignal('SIGTERM'));
}

if (require.main === module) {
  registerShutdownHandlers();
  startServer().catch((error) => {
    console.error('Server startup failed:', error);
    process.exitCode = 1;
  });
}

module.exports = { startServer, shutdown };