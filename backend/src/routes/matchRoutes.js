const express = require('express');
const { getCurrentMatchScore } = require('../controllers/matchController');

const router = express.Router();

router.get('/current', getCurrentMatchScore);

module.exports = router;