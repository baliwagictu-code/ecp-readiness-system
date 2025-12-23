const db = require("../db");
const {
  User,
  TeacherEducation,
  TeacherTraining,
  TeacherExperience,
  TeacherEligibility,
  Achievement
} = require("../models");
const { resolvePosition } = require("../constants/positionTitles");
const {
  findPositionGroup,
  DEFAULT_CAPS,
  EDUCATION_LEVEL_ORDER,
  ACHIEVEMENT_POINTS
} = require("../constants/readinessConfig");
const { calculateYears } = require("../models/teacherexperience");

const QUALIFIED = "QUALIFIED";
const NOT_QUALIFIED = "NOT_QUALIFIED";

const PERFORMANCE_RATING_MAP = {
  outstanding: 1.0,
  "very satisfactory": 0.85,
  satisfactory: 0.7,
  unsatisfactory: 0.4
};

function normalizePosition(positionCode, fallbackPosition) {
  const meta = resolvePosition({ code: positionCode, label: positionCode }) || resolvePosition({ code: fallbackPosition, label: fallbackPosition });
  if (!meta) return null;
  return { code: meta.code, label: meta.label };
}

function educationLevelRank(level) {
  const idx = EDUCATION_LEVEL_ORDER.indexOf(level);
  return idx === -1 ? null : idx;
}

function selectBestByLevel(records = [], level) {
  const filtered = records.filter((item) => item.level === level);
  if (!filtered.length) return null;

  return filtered.reduce((best, current) => {
    if (!best) {
      return {
        level: current.level,
        rank: educationLevelRank(current.level),
        unitsEarned: Number(current.unitsEarned) || 0,
        isCompleted: Boolean(current.isCompleted)
      };
    }

    const currentUnits = Number(current.unitsEarned) || 0;
    const bestUnits = Number(best.unitsEarned) || 0;
    const currentCompleted = Boolean(current.isCompleted);
    const bestCompleted = Boolean(best.isCompleted);

    if (currentCompleted && !bestCompleted) {
      return {
        level: current.level,
        rank: educationLevelRank(current.level),
        unitsEarned: currentUnits,
        isCompleted: currentCompleted
      };
    }

    if (currentUnits > bestUnits) {
      return {
        level: current.level,
        rank: educationLevelRank(current.level),
        unitsEarned: currentUnits,
        isCompleted: currentCompleted
      };
    }

    return best;
  }, null);
}

function pickHighestEducation(records = []) {
  if (!Array.isArray(records) || !records.length) return null;

  // Priority: Doctorate → Master's → Bachelor's (or remaining)
  const doctorate = selectBestByLevel(records, "Doctorate Degree");
  if (doctorate) return doctorate;

  const masters = selectBestByLevel(records, "Master's Degree");
  if (masters) return masters;

  return selectBestByLevel(records, "Bachelor's Degree") || null;
}

function sumExperienceYears(records = []) {
  return records.reduce((total, record) => {
    const years = calculateYears(record.startDate, record.endDate, record.isCurrent);
    return total + (Number.isFinite(years) ? years : 0);
  }, 0);
}

function sumTrainingHours(records = []) {
  return records.reduce((total, record) => total + (Number(record.hours) || 0), 0);
}

function mapAchievementPoints(records = []) {
  return records.reduce((total, record) => {
    const levelKey = typeof record.level === "string" ? record.level.trim() : null;
    const points = levelKey && ACHIEVEMENT_POINTS.levelWeights[levelKey]
      ? ACHIEVEMENT_POINTS.levelWeights[levelKey]
      : ACHIEVEMENT_POINTS.fallbackPoints;
    return total + points;
  }, 0);
}

function normalizeRatingToScore(value) {
  if (value == null) return null;

  if (typeof value === "string") {
    const key = value.trim().toLowerCase();
    if (PERFORMANCE_RATING_MAP[key] != null) {
      return PERFORMANCE_RATING_MAP[key];
    }
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;

  if (numeric >= 4.5) return PERFORMANCE_RATING_MAP.outstanding;
  if (numeric >= 4.0) return PERFORMANCE_RATING_MAP["very satisfactory"];
  if (numeric >= 3.0) return PERFORMANCE_RATING_MAP.satisfactory;
  return PERFORMANCE_RATING_MAP.unsatisfactory;
}

function computeEducationScore(highest, requirements) {
  if (!highest) return 0;
  const minUnits = requirements?.education?.minUnits || 0;
  const thresholdUnits = DEFAULT_CAPS.educationExcessUnitsThreshold;

  if (highest.rank >= educationLevelRank("Doctorate Degree")) return 1;
  if (highest.rank >= educationLevelRank("Master's Degree")) return 0.85;
  if ((Number(highest.unitsEarned) || 0) >= Math.max(minUnits, thresholdUnits)) return 0.7;
  return 0.5;
}

function computeExperienceScore(totalYears, requiredYears) {
  const excessYears = Math.max(0, (Number(totalYears) || 0) - (Number(requiredYears) || 0));
  return Math.min(excessYears / DEFAULT_CAPS.experienceYears, 1);
}

function computeTrainingScore(totalHours, requiredHours) {
  const excessHours = Math.max(0, (Number(totalHours) || 0) - (Number(requiredHours) || 0));
  return Math.min(excessHours / DEFAULT_CAPS.trainingHours, 1);
}

function computeAchievementScore(points) {
  return Math.min((Number(points) || 0) / (ACHIEVEMENT_POINTS.maxPoints || 1), 1);
}

async function loadApprovedRecords(teacherId) {
  const [education, training, experience, eligibility, achievements, ipcrfResult] = await Promise.all([
    TeacherEducation.findAll({ where: { teacherId, status: "Approved" }, order: [["createdAt", "DESC"]] }),
    TeacherTraining.findAll({ where: { teacherId, status: "Approved" }, order: [["startDate", "DESC"], ["createdAt", "DESC"]] }),
    TeacherExperience.findAll({ where: { teacherId, status: "Approved" }, order: [["startDate", "DESC"], ["createdAt", "DESC"]] }),
    TeacherEligibility.findAll({ where: { teacherId, status: "Approved" }, order: [["examinationDate", "DESC"], ["createdAt", "DESC"]] }),
    Achievement.findAll({ where: { teacherId, status: "Approved" }, order: [["createdAt", "DESC"]] }),
    db.query(
      `
        SELECT id, teacher_id, year, rating, status, file_path, created_at
        FROM ipcrf
        WHERE teacher_id = $1 AND status = 'approved'
        ORDER BY year DESC, created_at DESC
        LIMIT 10;
      `,
      [teacherId]
    )
  ]);

  return {
    education,
    training,
    experience,
    eligibility,
    achievements,
    ipcrf: Array.isArray(ipcrfResult?.rows) ? ipcrfResult.rows : []
  };
}

async function evaluateQualificationGates({ teacherId, targetPositionCode }) {
  const teacher = await User.findByPk(teacherId, { attributes: ["id", "roleId", "positionCode", "gradeLevelCode", "firstName", "lastName"] });

  if (!teacher || teacher.roleId !== "teacher") {
    const err = new Error("Teacher not found");
    err.status = 404;
    throw err;
  }

  const targetPosition = normalizePosition(targetPositionCode, teacher.positionCode);
  if (!targetPosition) {
    const err = new Error("Target position is required or unrecognized");
    err.status = 400;
    throw err;
  }

  const positionGroup = findPositionGroup(targetPosition.code);
  if (!positionGroup) {
    const err = new Error("No readiness configuration for the selected position");
    err.status = 400;
    throw err;
  }

  const requirements = positionGroup.requirements || {};
  const records = await loadApprovedRecords(teacher.id);

  const highestEducation = pickHighestEducation(records.education);
  const doctorateRecord = selectBestByLevel(records.education, "Doctorate Degree");
  const mastersRecord = selectBestByLevel(records.education, "Master's Degree");
  const totalExperienceYears = sumExperienceYears(records.experience);
  const totalTrainingHours = sumTrainingHours(records.training);
  const achievementPoints = mapAchievementPoints(records.achievements);
  const latestIpcrf = (records.ipcrf || []).slice(0, requirements.minIpcrfRecords || DEFAULT_CAPS.minIpcrfRecords);

  const educationPassed = Boolean(highestEducation) && (() => {
    // Doctorate and Master's are considered more than qualified and bypass unit checks.
    if (doctorateRecord) return true;
    if (mastersRecord) return true;

    const requiredLevelRank = educationLevelRank(requirements.education?.minLevel) ?? 0;
    const actualRank = educationLevelRank(highestEducation.level);
    const meetsLevel = actualRank != null && actualRank >= requiredLevelRank;
    const requiredUnits = Number(requirements.education?.minUnits) || 0;
    const meetsUnits = requiredUnits ? (Number(highestEducation.unitsEarned) || 0) >= requiredUnits : true;
    return meetsLevel && meetsUnits;
  })();

  const experiencePassed = totalExperienceYears >= (requirements.experienceYears || 0);
  const trainingPassed = totalTrainingHours >= (requirements.trainingHours || 0);
  const eligibilityPassed = Array.isArray(records.eligibility) && records.eligibility.some((item) => {
    const hasLicense = item.prcLicenseNumber && String(item.prcLicenseNumber).trim().length > 0;
    const isRa1080 = typeof item.eligibilityType === "string" && item.eligibilityType.toUpperCase() === "RA 1080";
    return hasLicense || isRa1080;
  });
  const performancePassed = (latestIpcrf || []).length >= (requirements.minIpcrfRecords || DEFAULT_CAPS.minIpcrfRecords);

  const gateResults = {
    education: {
      passed: educationPassed,
      actual: highestEducation,
      required: requirements.education
    },
    experience: {
      passed: experiencePassed,
      actualYears: totalExperienceYears,
      requiredYears: requirements.experienceYears || 0
    },
    training: {
      passed: trainingPassed,
      actualHours: totalTrainingHours,
      requiredHours: requirements.trainingHours || 0
    },
    eligibility: {
      passed: eligibilityPassed,
      required: requirements.requireEligibility !== false
    },
    performance: {
      passed: performancePassed,
      count: (latestIpcrf || []).length,
      requiredCount: requirements.minIpcrfRecords || DEFAULT_CAPS.minIpcrfRecords
    }
  };

  const failing = Object.entries(gateResults)
    .filter(([, result]) => !result.passed)
    .map(([key]) => key);

  const qualificationStatus = failing.length ? NOT_QUALIFIED : QUALIFIED;

  return {
    teacher,
    targetPosition,
    positionGroup,
    requirements,
    gateResults,
    qualificationStatus,
    records,
    metrics: {
      highestEducation,
      totalExperienceYears,
      totalTrainingHours,
      achievementPoints,
      latestIpcrf
    },
    failing
  };
}

async function evaluateReadiness({ teacherId, targetPositionCode }) {
  const gatePayload = await evaluateQualificationGates({ teacherId, targetPositionCode });
  const { teacher, gateResults, qualificationStatus, positionGroup, targetPosition, requirements, metrics } = gatePayload;

  const baseResponse = {
    qualification_status: qualificationStatus,
    target_position: targetPosition,
    current_position: teacher
      ? normalizePosition(teacher.positionCode, teacher.positionTitle || teacher.positionCode)
      : null,
    position_group: positionGroup ? { key: positionGroup.key, label: positionGroup.label } : null,
    gates: gateResults,
    readiness_score: null,
    breakdown: [],
    missing: [],
    recommendations: [],
    explanation: []
  };

  if (qualificationStatus !== QUALIFIED) {
    baseResponse.missing = gatePayload.failing.map((key) => {
      if (key === "education") return "Education gate not met";
      if (key === "experience") return "Experience gate not met";
      if (key === "training") return "Training gate not met";
      if (key === "eligibility") return "Eligibility gate not met";
      if (key === "performance") return "Performance gate not met (3 approved IPCRF required)";
      return `${key} gate not met`;
    });

    baseResponse.explanation.push(
      "Readiness score not computed because at least one qualification gate failed."
    );

    return baseResponse;
  }

  const weights = positionGroup?.weights || {};
  const normalizedPerformanceScores = metrics.latestIpcrf
    .slice(0, requirements.minIpcrfRecords || DEFAULT_CAPS.minIpcrfRecords)
    .map((item) => normalizeRatingToScore(item.rating))
    .filter((val) => val != null);
  const performanceScore = normalizedPerformanceScores.length
    ? normalizedPerformanceScores.reduce((sum, val) => sum + val, 0) / normalizedPerformanceScores.length
    : 0;

  const experienceScore = computeExperienceScore(metrics.totalExperienceYears, requirements.experienceYears || 0);
  const trainingScore = computeTrainingScore(metrics.totalTrainingHours, requirements.trainingHours || 0);
  const educationScore = computeEducationScore(metrics.highestEducation, requirements);
  const achievementScore = computeAchievementScore(metrics.achievementPoints);

  const breakdown = [
    {
      key: "performance",
      label: "Performance",
      score: performanceScore,
      weight: weights.performance || 0,
      contribution: performanceScore * (weights.performance || 0),
      value: Number((performanceScore * 100).toFixed(2)),
      required: 100
    },
    {
      key: "experience",
      label: "Experience",
      score: experienceScore,
      weight: weights.experience || 0,
      contribution: experienceScore * (weights.experience || 0),
      value: Number(metrics.totalExperienceYears.toFixed(2)),
      required: requirements.experienceYears || 0
    },
    {
      key: "training",
      label: "Training",
      score: trainingScore,
      weight: weights.training || 0,
      contribution: trainingScore * (weights.training || 0),
      value: metrics.totalTrainingHours,
      required: requirements.trainingHours || 0
    },
    {
      key: "education",
      label: "Education",
      score: educationScore,
      weight: weights.education || 0,
      contribution: educationScore * (weights.education || 0),
      value: Number((educationScore * 100).toFixed(0)),
      required: 100
    }
  ];

  const baseScore = breakdown.reduce((sum, item) => sum + item.contribution, 0); // 0-1
  const achievementBonus = achievementScore * (DEFAULT_CAPS.achievementBonusMax || 0); // percent bonus
  const readinessScore = Number((baseScore * 100 + achievementBonus).toFixed(2));

  breakdown.push({
    key: "achievement",
    label: "Achievements (bonus)",
    score: achievementScore,
    weight: 0,
    contribution: achievementBonus / 100,
    value: metrics.achievementPoints,
    required: ACHIEVEMENT_POINTS.maxPoints,
    bonus: achievementBonus
  });

  const recommendations = [];
  breakdown.forEach((item) => {
    if (item.key === "achievement" && metrics.achievementPoints < ACHIEVEMENT_POINTS.maxPoints / 2) {
      recommendations.push("Add more approved achievements to reach the target points.");
    }
    if (item.key === "training" && metrics.totalTrainingHours < requirements.trainingHours + 10) {
      recommendations.push("Complete additional training hours to strengthen your profile.");
    }
    if (item.key === "experience" && metrics.totalExperienceYears < requirements.experienceYears + 1) {
      recommendations.push("Gain more relevant experience time to exceed the minimum requirement.");
    }
    if (item.key === "performance" && performanceScore < 0.85) {
      recommendations.push("Maintain higher IPCRF ratings to improve the performance score.");
    }
  });

  baseResponse.readiness_score = readinessScore;
  baseResponse.breakdown = breakdown;
  baseResponse.recommendations = recommendations;
  baseResponse.missing = [];
  baseResponse.explanation.push(
    "All qualification gates passed. Base readiness is derived from weighted Performance, Experience, Training, and Education. Achievements add up to a 5% bonus on top of the base score."
  );

  return baseResponse;
}

module.exports = {
  evaluateQualificationGates,
  evaluateReadiness
};
