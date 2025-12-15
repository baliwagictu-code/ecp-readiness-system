const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const {
  createIPCRFSchema,
  updateIPCRFSchema,
  rejectIPCRFSchema,
  updateIPCRFMetricsSchema
} = require("../validators/ipcrf.validators");

const {
  uploadIPCRF,
  getTeacherIPCRF,
  getAllIPCRFRecords,
  approveIPCRF,
  rejectIPCRF,
  resubmitIPCRF,
  deleteIPCRF,
  updateIPCRFMetrics
} = require("../controllers/ipcrf.controller");

// Teacher uploads
router.post("/upload", auth, validate(createIPCRFSchema), uploadIPCRF);

// Teacher resubmit rejected record
router.put("/:id/resubmit", auth, validate(updateIPCRFSchema), resubmitIPCRF);
router.delete("/:id", auth, deleteIPCRF);

// Teacher personal records
router.get("/teacher/:teacherId", auth, getTeacherIPCRF);

// Admin: fetch all IPCRF
router.get("/admin/all", auth, getAllIPCRFRecords);

// Admin metrics update
router.put("/:id/metrics", auth, validate(updateIPCRFMetricsSchema), updateIPCRFMetrics);

// Admin approval
router.put("/:id/approve", auth, approveIPCRF);
router.put("/:id/reject", auth, validate(rejectIPCRFSchema), rejectIPCRF);

module.exports = router;
