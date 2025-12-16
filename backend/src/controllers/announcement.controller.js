const {
  createAnnouncement,
  updateAnnouncement,
  archiveAnnouncement,
  listAnnouncements,
  listApplications,
  applyToAnnouncement,
  markApplication
} = require("../services/announcement.service");

exports.create = async (req, res) => {
  try {
    const announcement = await createAnnouncement({
      payload: req.body || {},
      creatorId: req.user?.id || null,
      attachment: req.file || null
    });
    return res.status(201).json(announcement);
  } catch (error) {
    console.error("create announcement", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to create announcement" });
  }
};

exports.update = async (req, res) => {
  const { id } = req.params;
  try {
    const payload = { ...(req.body || {}) };
    const removeAttachment = payload.removeAttachment === "true" || payload.removeAttachment === true;
    delete payload.removeAttachment;
    const announcement = await updateAnnouncement(id, {
      payload,
      attachment: req.file || null,
      remover: removeAttachment
    });
    return res.json(announcement);
  } catch (error) {
    console.error("update announcement", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to update announcement" });
  }
};

exports.archive = async (req, res) => {
  const { id } = req.params;
  try {
    const announcement = await archiveAnnouncement(id);
    return res.json(announcement);
  } catch (error) {
    console.error("archive announcement", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to archive announcement" });
  }
};

exports.listForAdmin = async (req, res) => {
  try {
    const announcements = await listAnnouncements({
      filters: req.query || {},
      includeClosed: true
    });
    return res.json(announcements);
  } catch (error) {
    console.error("list announcements admin", error);
    return res.status(500).json({ message: "Failed to load announcements" });
  }
};

exports.listForTeacher = async (req, res) => {
  try {
    const announcements = await listAnnouncements({
      filters: req.query || {},
      teacherId: req.user?.id || null,
      includeClosed: true
    });
    return res.json(announcements);
  } catch (error) {
    console.error("list announcements teacher", error);
    return res.status(500).json({ message: "Failed to load announcements" });
  }
};

exports.apply = async (req, res) => {
  const { id } = req.params;
  try {
    const application = await applyToAnnouncement({ announcementId: id, teacherId: req.user.id });
    return res.status(201).json(application);
  } catch (error) {
    console.error("apply announcement", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to submit application" });
  }
};

exports.listApplications = async (req, res) => {
  try {
    const announcementId = req.params?.id || req.query?.announcementId;
    const { page, pageSize, status, search, announcementStatus } = req.query || {};
    const result = await listApplications({
      announcementId,
      status,
      announcementStatus,
      search,
      page,
      pageSize
    });
    return res.json(result);
  } catch (error) {
    console.error("list applications", error);
    return res.status(500).json({ message: "Failed to load applications" });
  }
};

exports.markApplication = async (req, res) => {
  const { id } = req.params;
  const { status, selection } = req.body || {};
  try {
    const application = await markApplication({
      applicationId: id,
      status,
      actorId: req.user.id,
      actorRole: req.user.role,
      selection
    });
    return res.json(application);
  } catch (error) {
    console.error("mark application", error);
    return res.status(error.status || 500).json({ message: error.message || "Failed to process application" });
  }
};
