const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = `uploads/ipcrf/${req.body.teacher_id}`;
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },

  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `IPCRF_${Date.now()}${ext}`);
  }
});

function fileFilter(req, file, cb) {
  if (file.mimetype !== "application/pdf") {
    cb(new Error("Only PDF files allowed"), false);
  } else {
    cb(null, true);
  }
}

const upload = multer({ storage, fileFilter });

module.exports = { upload };
