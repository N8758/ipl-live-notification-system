
const express = require("express");
const { updateTeam } = require("../controllers/adminController");
const { loginAdmin } = require("../controllers/adminAuthController");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Separate admin login
router.post("/login", loginAdmin);

// Protected admin team update
router.patch("/:id", adminMiddleware, updateTeam);

module.exports = router;
