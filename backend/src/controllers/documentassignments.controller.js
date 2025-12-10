const service = require("../services/documentassignments.service");

function handleError(res, error) {
  const status = error.status || 500;
  const message = error.message || "Server error";
  if (status >= 500) {
    console.error("document assignments error:", error);
  }
  return res.status(status).json({ message });
}

exports.listAssignments = async (req, res) => {
  try {
    const assignments = await service.listAssignments();
    return res.json(assignments);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.assignTeacher = async (req, res) => {
  try {
    const assignment = await service.assignTeacher({
      teacherId: Number(req.body.teacherId),
      assessorId: Number(req.body.assessorId),
      actor: {
        id: req.user.id,
        role: req.user.role
      }
    });

    return res.json({ message: "Assignment saved", assignment });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.removeAssignment = async (req, res) => {
  try {
    const result = await service.removeAssignment({
      teacherId: Number(req.params.teacherId),
      actor: {
        id: req.user.id,
        role: req.user.role
      }
    });

    return res.json({ message: "Assignment removed", ...result });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.getAssignmentForTeacher = async (req, res) => {
  try {
    const teacherId = Number(req.params.teacherId);
    if (Number.isNaN(teacherId)) {
      return res.status(400).json({ message: "Invalid teacherId" });
    }

    if (req.user.role === "teacher" && req.user.id !== teacherId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const assignment = await service.getAssignmentForTeacher({
      teacherId
    });

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    if (req.user.role === "assessor" && assignment.assessorId !== req.user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    return res.json(assignment);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.getAssignmentsForAssessor = async (req, res) => {
  try {
    let assessorId;

    if (req.user.role === "assessor") {
      assessorId = req.user.id;
    } else if (req.user.role === "admin") {
      assessorId = Number(req.params.assessorId || req.query.assessorId);
    } else {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (!assessorId || Number.isNaN(assessorId)) {
      return res.status(400).json({ message: "assessorId is required" });
    }

    const assignments = await service.getAssignmentsForAssessor({ assessorId });
    return res.json(assignments);
  } catch (error) {
    return handleError(res, error);
  }
};

exports.getTeacherDocumentsBundle = async (req, res) => {
  try {
    const teacherId = Number(req.params.teacherId);
    if (Number.isNaN(teacherId)) {
      return res.status(400).json({ message: "Invalid teacherId" });
    }

    const payload = await service.getTeacherDocumentsBundle({
      teacherId,
      requester: {
        id: req.user.id,
        role: req.user.role
      }
    });

    return res.json(payload);
  } catch (error) {
    return handleError(res, error);
  }
};
