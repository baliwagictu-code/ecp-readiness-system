const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const teacherId = req.query.teacher_id || req.body.teacher_id || "unknown";

    const dir = `uploads/ipcrf/${teacherId}`;
    fs.mkdirSync(dir, { recursive: true });

    cb(null, dir);
  },

  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = `IPCRF_${Date.now()}${ext}`;
    cb(null, name);
  }
});

function fileFilter(req, file, cb) {
  if (file.mimetype !== "application/pdf") {
    cb(new Error("Only PDF allowed"), false);
  } else {
    cb(null, true);
  }
}

module.exports = { upload: multer({ storage, fileFilter }) };
