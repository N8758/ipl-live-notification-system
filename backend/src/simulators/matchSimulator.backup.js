const Match = require('../models/Match');
const Team = require('../models/Team');
const { getSocketServer } = require('../sockets/socketServer');

const RUN_OUTCOMES = [0, 1, 2, 3, 4, 6];
const BOWLER_COUNT = 5;

let activeSimulator = null;
let startPromise = null;

function getRandomValue(random) {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError('The simulator random function must return a value in [0, 1).');
  }
  return value;
}

function selectTeams(teams, random) {
  const battingIndex = Math.floor(getRandomValue(random) * teams.length);
  let bowlingIndex = Math.floor(getRandomValue(random) * (teams.length - 1));
  if (bowlingIndex >= battingIndex) {
    bowlingIndex += 1;
  }

  return [teams[battingIndex], teams[bowlingIndex]];
}

function createBatter(number, isOnStrike) {
  return {
    name: `Demo Batter ${number}`,
    runs: 0,
    balls: 0,
    isOnStrike,
  };
}

function createBowler(number) {
  return {
    name: `Demo Bowler ${number}`,
    balls: 0,
    runsConceded: 0,
    wickets: 0,
  };
}

function formatOvers(completedOvers, ballsInOver) {
  return completedOvers + ballsInOver / 10;
}

function getBowlerScore(bowler) {
  return {
    name: bowler.name,
    overs: formatOvers(Math.floor(bowler.balls / 6), bowler.balls % 6),
    runsConceded: bowler.runsConceded,
    wickets: bowler.wickets,
  };
}

function teamForScore(team) {
  return {
    _id: team._id,
    name: team.name,
    short: team.short,
  };
}

function buildScorePayload(match, battingTeam, bowlingTeam) {
  return {
    matchId: match._id,
    battingTeam: teamForScore(battingTeam),
    bowlingTeam: teamForScore(bowlingTeam),
    runs: match.runs,
    wickets: match.wickets,
    overs: match.overs,
    totalOvers: match.totalOvers,
    currentBatters: match.currentBatters,
    currentBowler: match.currentBowler,
    currentOverBalls: match.currentOverBalls,
    status: match.status,
  };
}

function stopState(state) {
  state.stopped = true;
  if (state.interval) {
    clearInterval(state.interval);
    state.interval = null;
  }
}

async function simulateBall(state) {
  if (state.stopped) {
    return;
  }

  if (state.ballsInOver === 0 && state.totalBalls > 0) {
    state.currentOverBalls = [];
    const bowlerNumber = (state.completedOvers % BOWLER_COUNT) + 1;
    state.bowler = state.bowlers.get(bowlerNumber);
  }

  const isWicket = getRandomValue(state.random) < 0.06;
  const runs = isWicket
    ? 0
    : RUN_OUTCOMES[Math.floor(getRandomValue(state.random) * RUN_OUTCOMES.length)];
  const batter = state.batters[state.strikeIndex];

  batter.balls += 1;
  if (isWicket) {
    state.wickets += 1;
    state.bowler.wickets += 1;
    state.currentOverBalls.push('W');
    if (state.wickets < 10) {
      state.batters[state.strikeIndex] = createBatter(state.nextBatter, true);
      state.nextBatter += 1;
    }
  } else {
    batter.runs += runs;
    state.runs += runs;
    state.bowler.runsConceded += runs;
    state.currentOverBalls.push(String(runs));
    if (runs % 2 === 1) {
      state.strikeIndex = 1 - state.strikeIndex;
    }
  }

  state.bowler.balls += 1;
  state.ballsInOver += 1;
  state.totalBalls += 1;

  if (state.ballsInOver === 6) {
    state.completedOvers += 1;
    state.ballsInOver = 0;
    state.strikeIndex = 1 - state.strikeIndex;
  }

  state.batters.forEach((currentBatter, index) => {
    currentBatter.isOnStrike = index === state.strikeIndex;
  });

  const isComplete =
    state.wickets >= 10 || state.completedOvers >= state.totalOvers;
  const update = {
    battingTeam: state.battingTeam._id,
    bowlingTeam: state.bowlingTeam._id,
    runs: state.runs,
    wickets: state.wickets,
    overs: formatOvers(state.completedOvers, state.ballsInOver),
    totalOvers: state.totalOvers,
    currentBatters: state.batters,
    currentBowler: getBowlerScore(state.bowler),
    currentOverBalls: state.currentOverBalls,
    status: isComplete ? 'completed' : 'live',
  };

  const updatedMatch = await Match.findByIdAndUpdate(
    state.match._id,
    { $set: update },
    { new: true, runValidators: true }
  );
  if (!updatedMatch) {
    throw new Error('The live match could not be updated.');
  }
  state.match = updatedMatch;

  if (state.stopped) {
    return;
  }

  state.io.emit(
    'live-score',
    buildScorePayload(updatedMatch, state.battingTeam, state.bowlingTeam)
  );

  if (isComplete) {
    stopState(state);
  }
}

async function initializeSimulator(options) {
  const io = options.io || getSocketServer();
  const intervalMs = options.intervalMs === undefined ? 1000 : options.intervalMs;
  const totalOvers = options.totalOvers === undefined ? 20 : options.totalOvers;
  const random = options.random || Math.random;

  if (!io || typeof io.emit !== 'function') {
    throw new Error('Initialize Socket.IO before starting the match simulator.');
  }
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new RangeError('intervalMs must be a positive number.');
  }
  if (!Number.isInteger(totalOvers) || totalOvers < 1) {
    throw new RangeError('totalOvers must be a positive integer.');
  }
  if (typeof random !== 'function') {
    throw new TypeError('random must be a function.');
  }

  const teams = await Team.find().lean();
  if (teams.length < 2) {
    throw new Error('At least two IPL teams are required to start a match.');
  }

  const [battingTeam, bowlingTeam] = selectTeams(teams, random);
  const initialBatters = [
    createBatter(1, true),
    createBatter(2, false),
  ];
  const bowlers = new Map(
    Array.from({ length: BOWLER_COUNT }, (_, index) => {
      const number = index + 1;
      return [number, createBowler(number)];
    })
  );
  const initialBowler = bowlers.get(1);
  const match = await Match.findOneAndUpdate(
    { status: 'live' },
    {
      $set: {
        battingTeam: battingTeam._id,
        bowlingTeam: bowlingTeam._id,
        runs: 0,
        wickets: 0,
        overs: 0,
        totalOvers,
        currentBatters: initialBatters,
        currentBowler: {
          name: initialBowler.name,
          overs: 0,
          runsConceded: 0,
          wickets: 0,
        },
        currentOverBalls: [],
        status: 'live',
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

  if (!match) {
    throw new Error('The live match could not be created.');
  }

  const state = {
    io,
    match,
    battingTeam,
    bowlingTeam,
    totalOvers,
    random,
    runs: 0,
    wickets: 0,
    totalBalls: 0,
    completedOvers: 0,
    ballsInOver: 0,
    currentOverBalls: [],
    batters: initialBatters,
    strikeIndex: 0,
    nextBatter: 3,
    bowler: initialBowler,
    bowlers,
    interval: null,
    inFlight: null,
    stopped: false,
  };

  activeSimulator = state;
  state.interval = setInterval(() => {
    if (state.stopped || state.inFlight) {
      return;
    }

    state.inFlight = simulateBall(state)
      .catch((error) => {
        console.error('Match simulator stopped after an error:', error);
        stopState(state);
      })
      .finally(() => {
        state.inFlight = null;
        if (state.stopped && activeSimulator === state) {
          activeSimulator = null;
        }
      });
  }, intervalMs);

  return match;
}

async function startMatchSimulator(options = {}, overrides = {}) {
  if (startPromise) {
    return startPromise;
  }

  if (activeSimulator) {
    if (!activeSimulator.stopped) {
      return activeSimulator.match;
    }
    if (activeSimulator.inFlight) {
      await activeSimulator.inFlight;
    }
    if (activeSimulator && activeSimulator.stopped) {
      activeSimulator = null;
    }
  }

  const settings =
    options && typeof options.emit === 'function'
      ? { ...overrides, io: options }
      : { ...options, ...overrides };

  startPromise = initializeSimulator(settings);
  try {
    return await startPromise;
  } finally {
    startPromise = null;
  }
}

async function stopMatchSimulator() {
  if (!activeSimulator && startPromise) {
    try {
      await startPromise;
    } catch (_error) {
      return false;
    }
  }

  const state = activeSimulator;
  if (!state) {
    return false;
  }

  stopState(state);
  if (state.inFlight) {
    await state.inFlight;
  }
  if (activeSimulator === state) {
    activeSimulator = null;
  }
  return true;
}

module.exports = { startMatchSimulator, stopMatchSimulator };