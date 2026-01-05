const service = require("../services/announcementapplications.service");

exports.applyToAnnouncement = (req, res) => service.applyToAnnouncement(req, res);
exports.listTeacherApplications = (req, res) => service.listTeacherApplications(req, res);
exports.listApplications = (req, res) => service.listApplications(req, res);
exports.updateApplicationStatus = (req, res) => service.updateApplicationStatus(req, res);
exports.getApplicationsForAnnouncement = (req, res) => service.getApplicationsForAnnouncement(req, res);
