const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const controller = require("../controllers/training.controller");
const {
  createTrainingSchema,
  updateTrainingSchema,
  reviewTrainingSchema
} = require("../validators/training.validators");

// Teacher endpoints
router.get("/teacher/training", auth, controller.listTeacherTrainings);
router.post("/teacher/training", auth, validate(createTrainingSchema), controller.createTraining);
router.put(
  "/teacher/training/:id",
  auth,
  validate(updateTrainingSchema),
  controller.updateTraining
);
router.delete("/teacher/training/:id", auth, controller.deleteTraining);

// Admin endpoints
router.get("/admin/training", auth, controller.adminListTrainings);
router.put(
  "/admin/training/:id/review",
  auth,
  validate(reviewTrainingSchema),
  controller.adminReviewTraining
);

module.exports = router;
