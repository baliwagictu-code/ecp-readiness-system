const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const controller = require("../controllers/documentassignments.controller");

// Admin overview of all assignments
router.get("/", auth, requireRole("admin"), controller.listAssignments);

// Admin assigns or reassigns a teacher to an assessor
router.post("/", auth, requireRole("admin"), controller.assignTeacher);

// Admin removes an assignment
router.delete(
  "/:teacherId",
  auth,
  requireRole("admin"),
  controller.removeAssignment
);

// Admin can inspect assignments for a specific assessor
router.get(
  "/assessor/:assessorId",
  auth,
  requireRole("admin"),
  controller.getAssignmentsForAssessor
);

// Assessor fetches their current assignments
router.get(
  "/assessor",
  auth,
  requireRole("assessor"),
  controller.getAssignmentsForAssessor
);

// Aggregated document detail for assessors/admins/teacher (self)
router.get(
  "/teacher/:teacherId/records",
  auth,
  controller.getTeacherDocumentsBundle
);

// Admin, teacher (self), or assigned assessor fetch assignment detail
router.get("/teacher/:teacherId", auth, controller.getAssignmentForTeacher);

module.exports = router;
