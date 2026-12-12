const express = require('express');
const { getAllTeams, getTeamById } = require('../controllers/teamController');

const router = express.Router();

router.get('/', getAllTeams);
router.get('/:id', getTeamById);

module.exports = router;