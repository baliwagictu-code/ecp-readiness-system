const { Document } = require("../models");

// TEACHER: Submit document
exports.submitDocument = async (req, res) => {
  try {
    const { title, description, googleDriveLink } = req.body;

    const newDoc = await Document.create({
      teacherId: req.user.id,
      title,
      description,
      googleDriveLink,
      status: "pending",
      adminFeedback: ""
    });

    return res.status(201).json(newDoc);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// TEACHER: Get own documents
exports.getTeacherDocuments = async (req, res) => {
  try {
    const docs = await Document.findAll({
      where: { teacherId: req.user.id }
    });

    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ADMIN: View all submissions
exports.getAllDocuments = async (req, res) => {
  try {
    const docs = await Document.findAll();
    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ADMIN: Approve
exports.approveDocument = async (req, res) => {
  try {
    await Document.update(
      { status: "approved", adminFeedback: "" },
      { where: { id: req.params.id } }
    );

    return res.json({ message: "Document approved" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ADMIN: Reject
exports.rejectDocument = async (req, res) => {
  try {
    const { adminFeedback } = req.body;

    await Document.update(
      { status: "rejected", adminFeedback },
      { where: { id: req.params.id } }
    );

    return res.json({ message: "Document rejected" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
