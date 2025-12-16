const service = require("../services/documentactionlogs.service");

function handleError(res, error) {
  const status = error.status || 500;
  const message = error.message || "Server error";
  if (status >= 500) {
    console.error("document action logs error:", error);
  }
  return res.status(status).json({ message });
}

exports.listLogsForTeacher = async (req, res) => {
  try {
    const teacherId = Number(req.params.teacherId);
    if (Number.isNaN(teacherId)) {
      return res.status(400).json({ message: "Invalid teacherId" });
    }

    const canView = await service.canActorViewLogs({
      teacherId,
      actor: {
        id: req.user.id,
        role: req.user.role
      }
    });

    if (!canView) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const logs = await service.listLogsForTeacher({
      teacherId,
      section: req.query.section
    });

    return res.json(logs);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.listLogsForSelf = async (req, res) => {
  try {
    const logs = await service.listLogsForTeacher({
      teacherId: req.user.id,
      section: req.query.section
    });

    return res.json(logs);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.createLog = async (req, res) => {
  try {
    const teacherId = Number(req.body.teacherId);
    const section = typeof req.body.section === "string" ? req.body.section.trim() : "";
    const action = typeof req.body.action === "string" ? req.body.action.trim() : "";
    const details = typeof req.body.details === "string" ? req.body.details.trim() : null;

    if (Number.isNaN(teacherId) || teacherId <= 0) {
      return res.status(400).json({ message: "Valid teacherId is required" });
    }

    if (!section || !action) {
      return res.status(400).json({ message: "section and action are required" });
    }

    const canLog = await service.canActorViewLogs({
      teacherId,
      actor: {
        id: req.user.id,
        role: req.user.role
      }
    });

    if (!canLog) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await service.createLog({
      teacherId,
      actorId: req.user.id,
      actorRole: req.user.role,
      section,
      action,
      details
    });

    return res.status(201).json({ message: "Action logged" });
  } catch (error) {
    return handleError(res, error);
  }
};
