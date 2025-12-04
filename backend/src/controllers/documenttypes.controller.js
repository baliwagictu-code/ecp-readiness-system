const service = require("../services/documenttypes.service");

exports.list = async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const uploadableOnly = req.query.uploadable === "true";

    const rows = await service.listDocumentTypes({ includeInactive, uploadableOnly });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const doc = await service.createDocumentType(req.body);
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { docType } = req.params;
    const doc = await service.updateDocumentType(docType, req.body || {});
    res.json(doc);
  } catch (err) {
    const status = err.message === "Document type not found" ? 404 : 400;
    res.status(status).json({ message: err.message });
  }
};
