
const Match = require('../models/Match');

async function getCurrentMatchScore(_req, res, next) {
  try {
    const match = await Match.findOne({
      status: {
        $in: ['upcoming', 'live', 'innings_break', 'completed'],
      },
    })
      .populate('battingTeam', 'name short')
      .populate('bowlingTeam', 'name short')
      .populate('winner', 'name short')
      .populate('innings.battingTeam', 'name short')
      .populate('innings.bowlingTeam', 'name short')
      .sort({ createdAt: -1 });

    if (!match) {
      return res.status(200).json({
        match: null,
        status: 'no_match',
        message: 'No upcoming or active demo match scheduled.',
      });
    }

    return res.status(200).json({
      match: {
        _id: match._id,
        battingTeam: match.battingTeam,
        bowlingTeam: match.bowlingTeam,
        runs: match.runs,
        wickets: match.wickets,
        overs: match.overs,
        totalOvers: match.totalOvers,
        currentBatters: match.currentBatters,
        currentBowler: match.currentBowler,
        currentOverBalls: match.currentOverBalls,
        inningsNumber: match.inningsNumber,
        innings: match.innings,
        target: match.target,
        winner: match.winner,
        result: match.result,
        pointsApplied: match.pointsApplied,
        scheduledAt: match.scheduledAt,
        inningsBreakEndsAt: match.inningsBreakEndsAt,
        nextMatchAt: match.nextMatchAt,
        status: match.status,
      },
      status: match.status,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCurrentMatchScore,
  getCurrentMatch: getCurrentMatchScore,
};
