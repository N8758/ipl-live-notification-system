
const mongoose = require("mongoose");
const Team = require("../models/Team");

const editableTeamFields = new Set([
  "name",
  "short",
  "captain",
  "headCoach",
  "homeGround",
  "titles",
  "wins",
  "losses",
  "points",
]);

async function updateTeam(req, res, next) {
  // AdminMiddleware already verifies the admin JWT.
  if (!req.admin || req.admin.role !== "admin") {
    return res.status(403).json({
      message: "Admin access required.",
    });
  }

  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      message: "Invalid team ID.",
    });
  }

  const updates = req.body;

  if (
    !updates ||
    typeof updates !== "object" ||
    Array.isArray(updates)
  ) {
    return res.status(400).json({
      message: "Team update fields are required.",
    });
  }

  const fields = Object.keys(updates);

  if (fields.length === 0) {
    return res.status(400).json({
      message: "At least one team field is required.",
    });
  }

  const unknownFields = fields.filter(
    (field) => !editableTeamFields.has(field)
  );

  if (unknownFields.length > 0) {
    return res.status(400).json({
      message: `Unsupported team field(s): ${unknownFields.join(", ")}.`,
    });
  }

  try {
    const team = await Team.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!team) {
      return res.status(404).json({
        message: "Team not found.",
      });
    }

    return res.status(200).json({
      message: "Team updated successfully.",
      team,
    });
  } catch (error) {
    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Team short code is already in use.",
      });
    }

    return next(error);
  }
}

module.exports = {
  updateTeam,
  updateTeamDetails: updateTeam,
};
