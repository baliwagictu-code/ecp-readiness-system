const { TeacherDocument, DocumentType, User } = require("../models");
const documentActionLogService = require("./documentactionlogs.service");

async function logDocumentAction({ teacherId, actor, docType, action, details }) {
  if (!actor || !actor.id) return;

  await documentActionLogService.createLog({
    teacherId,
    actorId: actor.id,
    actorRole: actor.role,
    section: docType,
    action,
    details
  });
}

// ========== TEACHER: Get all documents submitted ==========
exports.getTeacherDocuments = async (req, res) => {
  try {
    const teacherId = req.user.id;

    const docs = await TeacherDocument.findAll({
      where: { teacherId },
      order: [["createdAt", "DESC"]],
    });

    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ========== TEACHER: Submit or update a document ==========
exports.submitDocument = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const docType = req.params.docType;
    const { driveLink } = req.body;

    if (!driveLink) {
      return res.status(400).json({ message: "Drive link is required" });
    }

    const docDefinition = await DocumentType.findOne({ where: { docType } });
    if (!docDefinition) {
      return res.status(404).json({ message: "Document type not found" });
    }

    if (!docDefinition.isActive) {
      return res.status(400).json({ message: "This document type is no longer active." });
    }

    if (!docDefinition.allowUpload) {
      return res.status(400).json({ message: "Uploads are disabled for this document type." });
    }

    const existing = await TeacherDocument.findOne({
      where: { teacherId, docType },
    });

    if (existing) {
      existing.driveLink = driveLink;
      existing.status = "Pending"; // reset status on update
      existing.adminFeedback = "";
      await existing.save();

      await logDocumentAction({
        teacherId,
        actor: { id: req.user.id, role: req.user.role },
        docType,
        action: "updated_submission",
        details: `Updated ${docDefinition.label || docType}`
      });

      return res.json({ message: "Document updated.", document: existing });
    }

    const newDoc = await TeacherDocument.create({
      teacherId,
      docType,
      driveLink,
      status: "Pending",
      adminFeedback: "",
    });

    await logDocumentAction({
      teacherId,
      actor: { id: req.user.id, role: req.user.role },
      docType,
      action: "submitted",
      details: `Submitted ${docDefinition.label || docType}`
    });

    return res.json({ message: "Document submitted.", document: newDoc });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.deleteTeacherDocument = async (req, res) => {
  try {
    const teacherId = req.user.id;
    const doc = await TeacherDocument.findByPk(req.params.id);

    if (!doc || doc.teacherId !== teacherId) {
      return res.status(404).json({ message: "Document not found" });
    }

    const currentStatus = (doc.status || "").toLowerCase();
    if (currentStatus !== "rejected") {
      return res.status(400).json({ message: "Only rejected documents can be deleted" });
    }

    const docDefinition = await DocumentType.findOne({ where: { docType: doc.docType } });

    await doc.destroy();

    await logDocumentAction({
      teacherId,
      actor: { id: req.user.id, role: req.user.role },
      docType: doc.docType,
      action: "deleted",
      details: `Deleted rejected ${docDefinition?.label || doc.docType}`
    });

    return res.json({ message: "Document deleted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};

// ========== ADMIN: View all teacher submissions ==========
exports.getAllDocuments = async (req, res) => {
  try {
    const docs = await TeacherDocument.findAll({
      include: [
        { model: User, attributes: ["id", "email"] },
        { model: DocumentType, attributes: ["label", "isActive", "allowUpload"] }
      ],
      order: [["teacherId", "ASC"]]
    });

    return res.json(docs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// ========== ADMIN: Approve ==========
exports.approveDocument = async (req, res) => {
  try {
    const doc = await TeacherDocument.findByPk(req.params.id);

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    doc.status = "Approved";
    doc.adminFeedback = "";
    await doc.save();

    await logDocumentAction({
      teacherId: doc.teacherId,
      actor: { id: req.user.id, role: req.user.role },
      docType: doc.docType,
      action: "approved",
      details: `Approved ${doc.docType}`
    });

    return res.json({ message: "Document approved" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// ========== ADMIN: Reject ==========
exports.rejectDocument = async (req, res) => {
  try {
    const doc = await TeacherDocument.findByPk(req.params.id);

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    doc.status = "Rejected";
    doc.adminFeedback = req.body.adminFeedback || "";
    await doc.save();

    await logDocumentAction({
      teacherId: doc.teacherId,
      actor: { id: req.user.id, role: req.user.role },
      docType: doc.docType,
      action: "rejected",
      details: `Rejected ${doc.docType}${doc.adminFeedback ? ` (${doc.adminFeedback})` : ""}`
    });

    return res.json({ message: "Document rejected" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
