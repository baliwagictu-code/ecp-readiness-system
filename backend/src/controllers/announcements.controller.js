const service = require("../services/announcements.service");

exports.listAnnouncements = (req, res) => service.listAnnouncements(req, res);
exports.createAnnouncement = (req, res) => service.createAnnouncement(req, res);
exports.updateAnnouncement = (req, res) => service.updateAnnouncement(req, res);
exports.getAnnouncement = (req, res) => service.getAnnouncement(req, res);
exports.archiveAnnouncement = (req, res) => service.archiveAnnouncement(req, res);
exports.reopenAnnouncement = (req, res) => service.reopenAnnouncement(req, res);
exports.closeAnnouncement = (req, res) => service.closeAnnouncement(req, res);
