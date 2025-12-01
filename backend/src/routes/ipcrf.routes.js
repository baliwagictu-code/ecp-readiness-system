const express = require("express");
const router = express.Router();

const { upload } = require("../middleware/multer");
const { uploadIPCRF, getTeacherIPCRF } = require("../controllers/ipcrf.controller");

router.post("/upload", upload.single("file"), uploadIPCRF);
router.get("/:teacherId", getTeacherIPCRF);

module.exports = router;
