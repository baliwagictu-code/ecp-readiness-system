const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const controller = require("../controllers/education.controller");
const {
  createEducationSchema,
  updateEducationSchema,
  reviewEducationSchema
} = require("../validators/education.validators");

// Teacher endpoints
router.get("/teacher/education", auth, controller.listTeacherEducation);
router.post("/teacher/education", auth, validate(createEducationSchema), controller.createEducation);
router.put("/teacher/education/:id", auth, validate(updateEducationSchema), controller.updateEducation);
router.delete("/teacher/education/:id", auth, controller.deleteEducation);

// Admin endpoints
router.get("/admin/education", auth, controller.adminListEducation);
router.put(
  "/admin/education/:id/review",
  auth,
  validate(reviewEducationSchema),
  controller.adminReviewEducation
);

module.exports = router;
