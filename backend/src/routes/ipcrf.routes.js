const express = require("express");
const router = express.Router();

const { upload } = require("../middleware/multer");

const {
  uploadIPCRF,
  getTeacherIPCRF,
  getAllIPCRFRecords,
  approveIPCRF,
  rejectIPCRF,
  resubmitIPCRF
} = require("../controllers/ipcrf.controller");

// Teacher uploads
router.post("/upload", upload.single("file"), uploadIPCRF);

// Teacher resubmit rejected record
router.put("/:id/resubmit", upload.single("file"), resubmitIPCRF);

// Teacher personal records
router.get("/teacher/:teacherId", getTeacherIPCRF);

// Admin: fetch all IPCRF
router.get("/admin/all", getAllIPCRFRecords);

// Admin approval
router.put("/:id/approve", approveIPCRF);
router.put("/:id/reject", rejectIPCRF);

module.exports = router;
