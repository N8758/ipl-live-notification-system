
const Match = require('../models/Match');
const Team = require('../models/Team');
const { getSocketServer } = require('../sockets/socketServer');

const DEFAULT_INTERVAL_MS = 1500;
const DEFAULT_TOTAL_OVERS = 20;
const INITIAL_START_DELAY_MS = 2 * 60 * 1000;
const INNINGS_BREAK_MS = 2 * 60 * 1000;
const MIN_NEXT_MATCH_DELAY_MS = 2 * 60 * 1000;
const MAX_NEXT_MATCH_DELAY_MS = 3 * 60 * 1000;
const BOWLER_COUNT = 5;
const RUN_OUTCOMES = [0, 1, 2, 3, 4, 6];

let activeSimulator = null;
let startPromise = null;

function randomInt(max) {
  return Math.floor(Math.random() * max);
}

function getRandomNextMatchTime() {
  const delay =
    MIN_NEXT_MATCH_DELAY_MS +
    Math.floor(
      Math.random() *
      (MAX_NEXT_MATCH_DELAY_MS - MIN_NEXT_MATCH_DELAY_MS + 1)
    );

  return new Date(Date.now() + delay);
}

function selectTeams(teams, previousTeamIds = []) {
  const available = teams.filter(
    team => !previousTeamIds.includes(String(team._id))
  );

  const pool = available.length >= 2 ? available : teams;

  if (pool.length < 2) {
    throw new Error('At least two IPL teams are required.');
  }

  const first = pool[randomInt(pool.length)];

  const remaining = pool.filter(
    team => String(team._id) !== String(first._id)
  );

  const second = remaining[randomInt(remaining.length)];

  return [first, second];
}

function createBatter(number, isOnStrike = false) {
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
    overs: 0,
    runsConceded: 0,
    wickets: 0,
    balls: 0,
  };
}

function formatOvers(balls) {
  return Math.floor(balls / 6) + (balls % 6) / 10;
}

function teamPayload(team) {
  return {
    _id: team._id,
    name: team.name,
    short: team.short,
  };
}

function emitScore(state) {
  state.io.emit('live-score', {
    matchId: state.match._id,
    battingTeam: teamPayload(state.battingTeam),
    bowlingTeam: teamPayload(state.bowlingTeam),
    runs: state.runs,
    wickets: state.wickets,
    overs: formatOvers(state.totalBalls),
    totalOvers: state.totalOvers,
    currentBatters: state.batters,
    currentBowler: state.bowler,
    currentOverBalls: state.currentOverBalls,
    inningsNumber: state.inningsNumber,
    target: state.target,
    firstInnings: state.firstInnings,
    status: state.match.status,
    scheduledAt: state.match.scheduledAt,
    inningsBreakEndsAt: state.match.inningsBreakEndsAt,
    nextMatchAt: state.match.nextMatchAt,
    winner: state.match.winner,
    result: state.match.result,
  });
}

function stopTimers(state) {
  if (state.interval) {
    clearInterval(state.interval);
    state.interval = null;
  }

  if (state.scheduleTimer) {
    clearTimeout(state.scheduleTimer);
    state.scheduleTimer = null;
  }
}

function createInningsSnapshot(state) {
  return {
    battingTeam: state.battingTeam._id,
    bowlingTeam: state.bowlingTeam._id,
    runs: state.runs,
    wickets: state.wickets,
    overs: formatOvers(state.totalBalls),
    totalOvers: state.totalOvers,
    currentBatters: state.batters,
    currentBowler: state.bowler,
    currentOverBalls: state.currentOverBalls,
    status: 'completed',
  };
}

function createState({
  io,
  match,
  battingTeam,
  bowlingTeam,
  intervalMs,
}) {
  return {
    io,
    match,
    battingTeam,
    bowlingTeam,
    intervalMs,
    totalOvers: match.totalOvers || DEFAULT_TOTAL_OVERS,
    inningsNumber: match.inningsNumber || 1,
    runs: match.runs || 0,
    wickets: match.wickets || 0,
    totalBalls: Math.round((match.overs || 0) * 10),

    batters: match.currentBatters?.length
      ? match.currentBatters.map(b => ({
        name: b.name,
        runs: b.runs,
        balls: b.balls,
        isOnStrike: b.isOnStrike,
      }))
      : [createBatter(1, true), createBatter(2)],

    currentOverBalls: match.currentOverBalls || [],

    bowler: match.currentBowler
      ? {
        ...(match.currentBowler.toObject?.() || match.currentBowler),
        balls: Math.round((match.currentBowler.overs || 0) * 10),
      }
      : createBowler(1),

    nextBatter: (match.currentBatters?.length || 2) + 1,
    target: match.target || null,
    firstInnings: match.innings?.[0] || null,
    interval: null,
    scheduleTimer: null,
    inFlight: null,
    stopped: false,
  };
}

async function saveScore(state, status = 'live') {
  const update = {
    battingTeam: state.battingTeam._id,
    bowlingTeam: state.bowlingTeam._id,
    runs: state.runs,
    wickets: state.wickets,
    overs: formatOvers(state.totalBalls),
    totalOvers: state.totalOvers,
    currentBatters: state.batters,

    currentBowler: {
      name: state.bowler.name,
      overs: formatOvers(state.bowler.balls),
      runsConceded: state.bowler.runsConceded,
      wickets: state.bowler.wickets,
    },

    currentOverBalls: state.currentOverBalls,
    inningsNumber: state.inningsNumber,
    target: state.target,
    status,
  };

  const updated = await Match.findByIdAndUpdate(
    state.match._id,
    { $set: update },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new Error('Unable to save match score.');
  }

  state.match = updated;

  return updated;
}

// WINNER: +1 win and +2 points
// LOSER: +1 loss and +0 points
// TIE: +1 point for both teams

async function applyPoints(state, winner, loser, isTie = false) {
  const session = await Match.startSession();

  try {
    await session.withTransaction(async () => {
      const match = await Match.findOneAndUpdate(
        {
          _id: state.match._id,
          pointsApplied: false,
        },
        {
          $set: {
            pointsApplied: true,
            winner: winner ? winner._id : null,
          },
        },
        { new: true, session }
      );

      if (!match) return;

      if (isTie) {
        await Team.updateOne(
          { _id: state.battingTeam._id },
          { $inc: { points: 1 } },
          { session }
        );

        await Team.updateOne(
          { _id: state.bowlingTeam._id },
          { $inc: { points: 1 } },
          { session }
        );
      } else {
        await Team.updateOne(
          { _id: winner._id },
          { $inc: { wins: 1, points: 2 } },
          { session }
        );

        await Team.updateOne(
          { _id: loser._id },
          { $inc: { losses: 1 } },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }
}

async function finishMatch(state) {
  stopTimers(state);

  const first = state.firstInnings;
  const second = createInningsSnapshot(state);

  const firstRuns = first.runs;
  const secondRuns = second.runs;

  let winner = null;
  let loser = null;
  let result;

  if (firstRuns > secondRuns) {
    winner = await Team.findById(first.battingTeam);
    loser = await Team.findById(second.battingTeam);

    result = `${winner.name} won by ${firstRuns - secondRuns} runs`;
  } else if (secondRuns > firstRuns) {
    winner = await Team.findById(second.battingTeam);
    loser = await Team.findById(first.battingTeam);

    result = `${winner.name} won by ${10 - second.wickets} wickets`;
  } else {
    result = 'Match tied';
  }

  await applyPoints(state, winner, loser, !winner);

  const completed = await Match.findByIdAndUpdate(
    state.match._id,
    {
      $set: {
        status: 'completed',
        innings: [first, second],
        winner: winner ? winner._id : null,
        result,
        pointsApplied: true,
        nextMatchAt: getRandomNextMatchTime(),
      },
    },
    { new: true }
  );

  if (!completed) {
    throw new Error('Unable to complete match.');
  }

  state.match = completed;

  state.io.emit('live-score', {
    matchId: completed._id,
    battingTeam: teamPayload(state.battingTeam),
    bowlingTeam: teamPayload(state.bowlingTeam),
    runs: state.runs,
    wickets: state.wickets,
    overs: formatOvers(state.totalBalls),
    totalOvers: state.totalOvers,
    inningsNumber: 2,
    status: 'completed',
    winner: winner ? teamPayload(winner) : null,
    result,
    firstInnings: first,
    secondInnings: second,
    nextMatchAt: completed.nextMatchAt,
  });

  console.log('Match completed:', result);

  scheduleNextMatch(state);
}

async function finishFirstInnings(state) {
  stopTimers(state);

  const first = createInningsSnapshot(state);

  const breakEndsAt = new Date(Date.now() + INNINGS_BREAK_MS);

  const updated = await Match.findByIdAndUpdate(
    state.match._id,
    {
      $set: {
        status: 'innings_break',
        innings: [first],
        inningsBreakEndsAt: breakEndsAt,
        target: first.runs + 1,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new Error('Unable to save first innings.');
  }

  state.match = updated;
  state.firstInnings = first;
  state.target = first.runs + 1;

  state.io.emit('live-score', {
    ...first,
    matchId: state.match._id,
    battingTeam: teamPayload(state.battingTeam),
    bowlingTeam: teamPayload(state.bowlingTeam),
    inningsNumber: 1,
    status: 'innings_break',
    target: state.target,
    firstInnings: first,
    inningsBreakEndsAt: breakEndsAt,
  });

  console.log('First innings completed. Innings break started.');

  state.scheduleTimer = setTimeout(() => {
    state.scheduleTimer = null;

    startSecondInnings(state).catch(handleError);
  }, INNINGS_BREAK_MS);
}

async function startSecondInnings(state) {
  if (state.stopped) return;

  const previousBatting = state.battingTeam;

  state.battingTeam = state.bowlingTeam;
  state.bowlingTeam = previousBatting;

  state.inningsNumber = 2;
  state.runs = 0;
  state.wickets = 0;
  state.totalBalls = 0;

  state.batters = [
    createBatter(1, true),
    createBatter(2),
  ];

  state.nextBatter = 3;
  state.currentOverBalls = [];
  state.bowler = createBowler(1);

  const updated = await Match.findByIdAndUpdate(
    state.match._id,
    {
      $set: {
        battingTeam: state.battingTeam._id,
        bowlingTeam: state.bowlingTeam._id,
        runs: 0,
        wickets: 0,
        overs: 0,
        currentBatters: state.batters,

        currentBowler: {
          name: state.bowler.name,
          overs: 0,
          runsConceded: 0,
          wickets: 0,
        },

        currentOverBalls: [],
        inningsNumber: 2,
        status: 'live',
        scheduledAt: new Date(),
        inningsBreakEndsAt: null,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new Error('Unable to start second innings.');
  }

  state.match = updated;

  emitScore(state);
  startBallInterval(state);
}

async function simulateBall(state) {
  if (state.stopped) return;

  if (
    state.totalBalls > 0 &&
    state.totalBalls % 6 === 0
  ) {
    state.currentOverBalls = [];

    const bowlerNumber =
      (Math.floor(state.totalBalls / 6) % BOWLER_COUNT) + 1;

    state.bowler = createBowler(bowlerNumber);
  }

  const wicket = Math.random() < 0.055;

  const runs = wicket
    ? 0
    : RUN_OUTCOMES[randomInt(RUN_OUTCOMES.length)];

  const batter =
    state.batters.find(b => b.isOnStrike) ||
    state.batters[0];

  batter.balls += 1;
  state.bowler.balls += 1;

  if (wicket) {
    state.wickets += 1;
    state.bowler.wickets += 1;

    state.currentOverBalls.push('W');

    if (state.wickets < 10) {
      const index = state.batters.indexOf(batter);

      state.batters[index] = createBatter(
        state.nextBatter,
        true
      );

      state.nextBatter += 1;
    }
  } else {
    batter.runs += runs;
    state.runs += runs;
    state.bowler.runsConceded += runs;

    state.currentOverBalls.push(String(runs));

    if (runs % 2 === 1) {
      state.batters.forEach(b => {
        b.isOnStrike = !b.isOnStrike;
      });
    }
  }

  state.totalBalls += 1;

  if (state.totalBalls % 6 === 0) {
    state.batters.forEach(b => {
      b.isOnStrike = !b.isOnStrike;
    });
  }

  if (state.batters.length === 2) {
    const strikerCount = state.batters.filter(
      b => b.isOnStrike
    ).length;

    if (strikerCount !== 1) {
      state.batters[0].isOnStrike = true;
      state.batters[1].isOnStrike = false;
    }
  }

  const inningsOver =
    state.wickets >= 10 ||
    state.totalBalls >= state.totalOvers * 6;

  await saveScore(
    state,
    inningsOver ? 'completed' : 'live'
  );

  if (state.stopped) return;

  emitScore(state);

  if (
    state.inningsNumber === 2 &&
    state.runs >= state.target
  ) {
    await finishMatch(state);
    return;
  }

  if (inningsOver) {
    if (state.inningsNumber === 1) {
      await finishFirstInnings(state);
    } else {
      await finishMatch(state);
    }
  }
}

function startBallInterval(state) {
  if (state.stopped || state.interval) return;

  state.interval = setInterval(() => {
    if (state.stopped || state.inFlight) return;

    state.inFlight = simulateBall(state)
      .catch(handleError)
      .finally(() => {
        state.inFlight = null;
      });
  }, state.intervalMs);
}

function handleError(error) {
  console.error('Match simulator error:', error);

  if (activeSimulator) {
    stopTimers(activeSimulator);
    activeSimulator.stopped = true;
    activeSimulator = null;
  }
}

function scheduleNextMatch(state) {
  const nextAt = state.match.nextMatchAt;

  state.scheduleTimer = setTimeout(async () => {
    state.scheduleTimer = null;

    try {
      if (activeSimulator !== state) return;

      state.stopped = true;
      activeSimulator = null;

      await createNextMatch(
        state.io,
        state.intervalMs,
        [
          String(state.battingTeam._id),
          String(state.bowlingTeam._id),
        ]
      );
    } catch (error) {
      handleError(error);
    }
  }, Math.max(0, new Date(nextAt).getTime() - Date.now()));
}

async function createNextMatch(
  io,
  intervalMs,
  previousTeamIds = []
) {
  const teams = await Team.find().lean();

  if (teams.length < 2) {
    throw new Error('At least two IPL teams are required.');
  }

  const [battingTeam, bowlingTeam] = selectTeams(
    teams,
    previousTeamIds
  );

  // The random countdown has already finished.
  // Start the newly selected match immediately.
  const scheduledAt = new Date();

  const match = await Match.create({
    battingTeam: battingTeam._id,
    bowlingTeam: bowlingTeam._id,
    runs: 0,
    wickets: 0,
    overs: 0,
    totalOvers: DEFAULT_TOTAL_OVERS,
    inningsNumber: 1,
    innings: [],

    currentBatters: [
      createBatter(1, true),
      createBatter(2),
    ],

    currentBowler: {
      name: 'Demo Bowler 1',
      overs: 0,
      runsConceded: 0,
      wickets: 0,
    },

    currentOverBalls: [],
    scheduledAt,
    status: 'upcoming',
  });

  const state = createState({
    io,
    match,
    battingTeam,
    bowlingTeam,
    intervalMs,
  });

  activeSimulator = state;

  io.emit('live-score', {
    matchId: match._id,
    battingTeam: teamPayload(battingTeam),
    bowlingTeam: teamPayload(bowlingTeam),
    runs: 0,
    wickets: 0,
    overs: 0,
    totalOvers: DEFAULT_TOTAL_OVERS,
    inningsNumber: 1,
    currentBatters: state.batters,
    currentBowler: match.currentBowler,
    currentOverBalls: [],
    status: 'upcoming',
    scheduledAt,
  });

  scheduleInitialStart(state);

  console.log(
    `Next match scheduled: ${battingTeam.name} vs ${bowlingTeam.name}`
  );

  return match;
}

function scheduleInitialStart(state) {
  const delay = Math.max(
    0,
    new Date(state.match.scheduledAt).getTime() - Date.now()
  );

  state.scheduleTimer = setTimeout(async () => {
    state.scheduleTimer = null;

    try {
      if (state.stopped) return;

      const updated = await Match.findByIdAndUpdate(
        state.match._id,
        { $set: { status: 'live' } },
        { new: true }
      );

      if (!updated) {
        throw new Error('Unable to start scheduled match.');
      }

      state.match = updated;

      emitScore(state);
      startBallInterval(state);
    } catch (error) {
      handleError(error);
    }
  }, delay);
}

async function initializeSimulator(options = {}) {
  const io = options.io || getSocketServer();

  const intervalMs =
    options.intervalMs ?? DEFAULT_INTERVAL_MS;

  const totalOvers =
    options.totalOvers ?? DEFAULT_TOTAL_OVERS;

  const startDelayMs =
    options.startDelayMs ?? INITIAL_START_DELAY_MS;

  if (!io || typeof io.emit !== 'function') {
    throw new Error(
      'Initialize Socket.IO before starting the simulator.'
    );
  }

  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new RangeError('intervalMs must be positive.');
  }

  if (!Number.isInteger(totalOvers) || totalOvers < 1) {
    throw new RangeError('totalOvers must be a positive integer.');
  }

  // First recover an active or upcoming match.
  const existingMatch = await Match.findOne({
    status: {
      $in: ['upcoming', 'live', 'innings_break'],
    },
  })
    .populate('battingTeam')
    .populate('bowlingTeam')
    .sort({ createdAt: -1 });

  if (existingMatch) {
    if (
      !existingMatch.battingTeam ||
      !existingMatch.bowlingTeam
    ) {
      throw new Error('Existing match has missing team data.');
    }

    const state = createState({
      io,
      match: existingMatch,
      battingTeam: existingMatch.battingTeam,
      bowlingTeam: existingMatch.bowlingTeam,
      intervalMs,
    });

    activeSimulator = state;

    emitScore(state);

    if (existingMatch.status === 'upcoming') {
      scheduleInitialStart(state);
    } else if (existingMatch.status === 'live') {
      startBallInterval(state);
    } else if (existingMatch.status === 'innings_break') {
      const remaining = Math.max(
        0,
        new Date(
          existingMatch.inningsBreakEndsAt
        ).getTime() - Date.now()
      );

      state.scheduleTimer = setTimeout(() => {
        state.scheduleTimer = null;

        startSecondInnings(state).catch(handleError);
      }, remaining);
    }

    console.log(
      `Resumed existing match: ${existingMatch._id}`
    );

    return existingMatch;
  }

  // Recover a completed match waiting for the next match.
  const completedMatch = await Match.findOne({
    status: 'completed',
    nextMatchAt: { $exists: true, $ne: null },
  })
    .populate('battingTeam')
    .populate('bowlingTeam')
    .populate('winner')
    .sort({ createdAt: -1 });

  if (completedMatch) {
    if (
      !completedMatch.battingTeam ||
      !completedMatch.bowlingTeam
    ) {
      throw new Error(
        'Completed match has missing team data.'
      );
    }

    const state = createState({
      io,
      match: completedMatch,
      battingTeam: completedMatch.battingTeam,
      bowlingTeam: completedMatch.bowlingTeam,
      intervalMs,
    });

    activeSimulator = state;

    io.emit('live-score', {
      matchId: completedMatch._id,
      battingTeam: teamPayload(completedMatch.battingTeam),
      bowlingTeam: teamPayload(completedMatch.bowlingTeam),
      status: 'completed',
      winner: completedMatch.winner
        ? teamPayload(completedMatch.winner)
        : null,
      result: completedMatch.result,
      innings: completedMatch.innings,
      firstInnings: completedMatch.innings?.[0] || null,
      secondInnings: completedMatch.innings?.[1] || null,
      nextMatchAt: completedMatch.nextMatchAt,
    });

    scheduleNextMatch(state);

    console.log(
      'Recovered completed match countdown.'
    );

    return completedMatch;
  }

  // No previous match found: create the first match.
  const teams = await Team.find().lean();

  if (teams.length < 2) {
    throw new Error('At least two IPL teams are required.');
  }

  const [battingTeam, bowlingTeam] = selectTeams(teams);

  const scheduledAt = new Date(
    Date.now() + startDelayMs
  );

  const match = await Match.create({
    battingTeam: battingTeam._id,
    bowlingTeam: bowlingTeam._id,
    runs: 0,
    wickets: 0,
    overs: 0,
    totalOvers,
    inningsNumber: 1,
    innings: [],

    currentBatters: [
      createBatter(1, true),
      createBatter(2),
    ],

    currentBowler: {
      name: 'Demo Bowler 1',
      overs: 0,
      runsConceded: 0,
      wickets: 0,
    },

    currentOverBalls: [],
    scheduledAt,
    status: 'upcoming',
  });

  const state = createState({
    io,
    match,
    battingTeam,
    bowlingTeam,
    intervalMs,
  });

  activeSimulator = state;

  emitScore(state);
  scheduleInitialStart(state);

  console.log(
    `First match scheduled: ${battingTeam.name} vs ${bowlingTeam.name}`
  );

  return match;
}

async function startMatchSimulator(
  options = {},
  overrides = {}
) {
  if (startPromise) return startPromise;

  if (activeSimulator && !activeSimulator.stopped) {
    return activeSimulator.match;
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
  const state = activeSimulator;

  if (!state) return false;

  state.stopped = true;

  stopTimers(state);

  if (state.inFlight) {
    await state.inFlight;
  }

  if (activeSimulator === state) {
    activeSimulator = null;
  }

  return true;
}

module.exports = {
  startMatchSimulator,
  stopMatchSimulator,
};
