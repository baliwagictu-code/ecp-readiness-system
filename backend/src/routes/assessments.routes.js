const express = require("express");
const router = express.Router();

const assessmentsCtrl = require("../controllers/assessments.controller");
const indicatorsCtrl = require("../controllers/indicators.controller");

// Assign assessor → teacher
router.post("/assign", assessmentsCtrl.assignAssessor);

// Get all teachers assigned to an assessor
router.get("/assessor/:assessorId", assessmentsCtrl.getAssignmentsForAssessor);

// Load assignment details
router.get("/assignment/:id", assessmentsCtrl.getAssignmentById);

// Load PPST indicators dynamically
router.get("/indicators", indicatorsCtrl.getIndicatorsByPositionAndType);

// Save draft
router.post("/assignment/:id/observation/save", assessmentsCtrl.saveObservationDraft);

// Submit final observation
router.post("/assignment/:id/observation/submit", assessmentsCtrl.submitObservation);

// Admin view all observations
router.get("/admin/observations", assessmentsCtrl.getAllObservations);

// Approve / Reject
router.put("/observation/:id/approve", assessmentsCtrl.approveObservation);
router.put("/observation/:id/reject", assessmentsCtrl.rejectObservation);

// Teacher view their assessments
router.get("/teacher/:teacherId", assessmentsCtrl.getObservationsForTeacher);

module.exports = router;
