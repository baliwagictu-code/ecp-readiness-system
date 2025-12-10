const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const controller = require("../controllers/eligibility.controller");
const {
  createEligibilitySchema,
  updateEligibilitySchema,
  reviewEligibilitySchema
} = require("../validators/eligibility.validators");

router.get("/teacher/eligibility", auth, controller.listTeacherEligibility);
router.post("/teacher/eligibility", auth, validate(createEligibilitySchema), controller.createEligibility);
router.put("/teacher/eligibility/:id", auth, validate(updateEligibilitySchema), controller.updateEligibility);
router.delete("/teacher/eligibility/:id", auth, controller.deleteEligibility);

router.get("/admin/eligibility", auth, controller.adminListEligibility);
router.put(
  "/admin/eligibility/:id/review",
  auth,
  validate(reviewEligibilitySchema),
  controller.adminReviewEligibility
);

module.exports = router;
