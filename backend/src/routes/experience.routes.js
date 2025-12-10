const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const controller = require("../controllers/experience.controller");
const {
  createExperienceSchema,
  updateExperienceSchema,
  reviewExperienceSchema
} = require("../validators/experience.validators");

// Teacher endpoints
router.get("/teacher/experience", auth, controller.listTeacherExperiences);
router.post(
  "/teacher/experience",
  auth,
  validate(createExperienceSchema),
  controller.createExperience
);
router.put(
  "/teacher/experience/:id",
  auth,
  validate(updateExperienceSchema),
  controller.updateExperience
);
router.delete("/teacher/experience/:id", auth, controller.deleteExperience);

// Admin endpoints
router.get("/admin/experience", auth, controller.adminListExperiences);
router.put(
  "/admin/experience/:id/review",
  auth,
  validate(reviewExperienceSchema),
  controller.adminReviewExperience
);

module.exports = router;
