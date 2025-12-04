const { DocumentType } = require("../models");

function normalizeDocType(value) {
  if (!value) return "";
  return value
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9-_]/g, "")
    .toLowerCase();
}

exports.listDocumentTypes = async ({ includeInactive = false, uploadableOnly = false }) => {
  const where = {};

  if (!includeInactive) {
    where.isActive = true;
  }

  if (uploadableOnly) {
    where.allowUpload = true;
  }

  const rows = await DocumentType.findAll({
    where,
    order: [["createdAt", "ASC"]],
  });

  return rows;
};

exports.createDocumentType = async ({ docType, label, required = false, allowUpload = true, isActive = true }) => {
  if (!label || !label.trim()) {
    throw new Error("Label is required");
  }

  const normalizedDocType = docType && docType.trim().length > 0 ? normalizeDocType(docType) : normalizeDocType(label);

  if (!normalizedDocType) {
    throw new Error("docType is required");
  }

  const existing = await DocumentType.findOne({ where: { docType: normalizedDocType } });
  if (existing) {
    throw new Error("A document type with the same key already exists");
  }

  const doc = await DocumentType.create({
    docType: normalizedDocType,
    label: label.trim(),
    required: Boolean(required),
    allowUpload: Boolean(allowUpload),
    isActive: Boolean(isActive),
  });

  return doc;
};

exports.updateDocumentType = async (docType, payload) => {
  const doc = await DocumentType.findOne({ where: { docType } });

  if (!doc) {
    throw new Error("Document type not found");
  }

  const updates = {};

  if (Object.prototype.hasOwnProperty.call(payload, "label")) {
    if (!payload.label || !payload.label.trim()) {
      throw new Error("Label cannot be empty");
    }
    updates.label = payload.label.trim();
  }

  if (Object.prototype.hasOwnProperty.call(payload, "required")) {
    updates.required = Boolean(payload.required);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "allowUpload")) {
    updates.allowUpload = Boolean(payload.allowUpload);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "isActive")) {
    updates.isActive = Boolean(payload.isActive);
    if (!updates.isActive) {
      updates.allowUpload = false;
    }
  }

  if (!Object.keys(updates).length) {
    throw new Error("No changes provided");
  }

  await doc.update(updates);
  await doc.reload();

  return doc;
};
