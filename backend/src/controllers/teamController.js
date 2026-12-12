const mongoose = require('mongoose');
const Team = require('../models/Team');

async function getAllTeams(_req, res, next) {
  try {
    const teams = await Team.find().sort({ name: 1 });
    return res.status(200).json(teams);
  } catch (error) {
    return next(error);
  }
}

async function getTeamById(req, res, next) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid team ID.' });
  }

  try {
    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    return res.status(200).json(team);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllTeams,
  getTeams: getAllTeams,
  getTeamById,
};