const express = require("express");
const router = express.Router();
const db = require("../db");
const auth = require("../middleware/auth.middleware");
const requireRole = require("../middleware/role.middleware");
const {
  User,
  TeacherEducation,
  TeacherEligibility,
  TeacherTraining,
  TeacherExperience,
  Achievement,
  AnnouncementApplication,
  TeacherAnnouncement
} = require("../models");
const { resolvePosition } = require("../constants/positionTitles");

// GET ALL TEACHERS
router.get("/teachers", auth, requireRole("admin", "assessor"), async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email, "firstName", "lastName", "middleName", "positionCode", "school", "gradeLevelCode", "employeeId"
       FROM "Users"
       WHERE "roleId" = 'teacher'`
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Error loading teachers:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET TEACHER OVERVIEW (aggregated)
router.get("/teachers/:id/overview", auth, requireRole("admin", "assessor"), async (req, res) => {
  try {
    const teacherId = Number(req.params.id);
    if (Number.isNaN(teacherId)) {
      return res.status(400).json({ message: "Invalid teacher id" });
    }

    const teacher = await User.findByPk(teacherId, {
      attributes: ["id", "email", "roleId", "firstName", "lastName", "middleName", "positionCode", "gradeLevelCode", "school", "employeeId", "contactNumber"]
    });

    if (!teacher || teacher.roleId !== "teacher") {
      return res.status(404).json({ message: "Teacher not found" });
    }

    const [education, eligibility, training, experience, achievements, ipcrf, applications] = await Promise.all([
      TeacherEducation.findAll({ where: { teacherId }, order: [["createdAt", "DESC"]] }),
      TeacherEligibility.findAll({ where: { teacherId }, order: [["createdAt", "DESC"]] }),
      TeacherTraining.findAll({ where: { teacherId }, order: [["startDate", "DESC"]] }),
      TeacherExperience.findAll({ where: { teacherId }, order: [["startDate", "DESC"]] }),
      Achievement.findAll({ where: { teacherId }, order: [["year", "DESC"]] }),
      db.query("SELECT id, teacher_id, year, rating, status, file_path, admin_notes FROM ipcrf WHERE teacher_id = $1 ORDER BY year DESC", [teacherId]),
      AnnouncementApplication.findAll({
        where: { teacherId },
        include: [
          {
            model: TeacherAnnouncement,
            as: "announcement",
            attributes: ["title", "positionCode", "gradeLevelCode", "school"]
          }
        ],
        order: [["submittedAt", "DESC"]]
      })
    ]);

    const name = [teacher.firstName, teacher.middleName, teacher.lastName].filter(Boolean).join(" ") || teacher.email?.split("@")[0] || "Teacher";
    const resolvedPosition = resolvePosition({ code: teacher.positionCode, label: null });
    const currentExperience = experience.find((item) => item.isCurrent) || experience[0];
    const experiencePosition = currentExperience ? currentExperience.positionTitle : null;

    const positionLabel = (resolvedPosition && resolvedPosition.label) || experiencePosition || "--";

    const profile = {
      id: teacher.id,
      email: teacher.email,
      status: "Active",
      name,
      position: positionLabel,
      positionCode: resolvedPosition ? resolvedPosition.code : teacher.positionCode || null,
      gradeLevel: teacher.gradeLevelCode || "--",
      school: teacher.school || "--",
      employeeId: teacher.employeeId || `T-${teacher.id}`,
      contactNumber: teacher.contactNumber || "--"
    };

    const payload = {
      profile,
      employment: experience.map((item) => item.get ? item.get({ plain: true }) : item),
      education: education.map((item) => item.get ? item.get({ plain: true }) : item),
      eligibility: eligibility.map((item) => item.get ? item.get({ plain: true }) : item),
      training: training.map((item) => item.get ? item.get({ plain: true }) : item),
      experience: experience.map((item) => item.get ? item.get({ plain: true }) : item),
      performance: ipcrf?.rows || [],
      achievements: achievements.map((item) => item.get ? item.get({ plain: true }) : item),
      readiness: null,
      applications: applications.map((item) => {
        const plain = item.get ? item.get({ plain: true }) : item;
        return {
          id: plain.id,
          position: plain.announcement?.positionCode || plain.announcement?.title || "--",
          submittedOn: plain.submittedAt,
          status: plain.status,
          notes: plain.announcement?.school || ""
        };
      })
    };

    res.json(payload);
  } catch (err) {
    console.error("Error loading teacher overview:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET ALL ASSESSORS
router.get("/assessors", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, email 
       FROM "Users"
       WHERE "roleId" = 'assessor'`
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Error loading assessors:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
