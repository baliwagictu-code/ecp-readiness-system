const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const role = require("../middleware/role.middleware");
const validate = require("../middleware/validate.middleware");
const upload = require("../middleware/achievements-upload.middleware");

const {
  createAchievement,
  listTeacherAchievements,
  getAchievementById,
  updateAchievement,
  deleteAchievement,
  uploadEvidence,
  listPendingAchievements,
  reviewAchievement
} = require("../controllers/achievement.controller");

const {
  createAchievementSchema,
  updateAchievementSchema,
  reviewSchema
} = require("../validators/achievement.validators");

// Teacher endpoints
router.post("/", auth, role("teacher"), validate(createAchievementSchema), createAchievement);
router.get("/my", auth, role("teacher"), listTeacherAchievements);
router.get("/:id", auth, getAchievementById);
router.put("/:id", auth, role("teacher"), validate(updateAchievementSchema), updateAchievement);
router.delete("/:id", auth, role("teacher"), deleteAchievement);
router.post("/:id/upload", auth, role("teacher"), upload.array("files", 5), uploadEvidence);

// Admin endpoints
router.get("/admin/pending", auth, role("admin"), listPendingAchievements);
router.put("/admin/:id/review", auth, role("admin"), validate(reviewSchema), reviewAchievement);

module.exports = router;
