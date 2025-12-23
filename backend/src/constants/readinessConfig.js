const EDUCATION_LEVEL_ORDER = [
  "Bachelor's Degree",
  "Master's Degree",
  "Doctorate Degree"
];

const DEFAULT_CAPS = {
  experienceYears: 5,
  trainingHours: 40,
  achievementPoints: 20,
  educationExcessUnitsThreshold: 18,
  minIpcrfRecords: 3,
  achievementBonusMax: 5 // percent bonus cap
};

// Configuration is grouped to keep both gate requirements and scoring weights together.
const POSITION_GROUPS = [
  {
    key: "T1_T2",
    label: "Teacher I / II",
    positions: ["T1", "T2"],
    requirements: {
      education: { minLevel: "Bachelor's Degree", minUnits: 0 },
      experienceYears: 1,
      trainingHours: 8,
      requireEligibility: true,
      minIpcrfRecords: 3
    },
    weights: { performance: 0.45, experience: 0.20, training: 0.25, education: 0.10, achievement: 0 }
  },
  {
    key: "T3_T4",
    label: "Teacher III / IV",
    positions: ["T3", "T4"],
    requirements: {
      education: { minLevel: "Bachelor's Degree", minUnits: 0 },
      experienceYears: 2,
      trainingHours: 16,
      requireEligibility: true,
      minIpcrfRecords: 3
    },
    weights: { performance: 0.40, experience: 0.25, training: 0.20, education: 0.15, achievement: 0 }
  },
  {
    key: "T5_T6",
    label: "Teacher V / VI",
    positions: ["T5", "T6"],
    requirements: {
      education: { minLevel: "Bachelor's Degree", minUnits: 18 },
      experienceYears: 3,
      trainingHours: 24,
      requireEligibility: true,
      minIpcrfRecords: 3
    },
    weights: { performance: 0.35, experience: 0.30, training: 0.15, education: 0.20, achievement: 0 }
  },
  {
    key: "T7",
    label: "Teacher VII",
    positions: ["T7"],
    requirements: {
      education: { minLevel: "Master's Degree", minUnits: 0 },
      experienceYears: 4,
      trainingHours: 32,
      requireEligibility: true,
      minIpcrfRecords: 3
    },
    weights: { performance: 0.25, experience: 0.35, training: 0.15, education: 0.25, achievement: 0 }
  },
  {
    key: "MT1_MT2",
    label: "Master Teacher I / II",
    positions: ["MT1", "MT2"],
    requirements: {
      education: { minLevel: "Master's Degree", minUnits: 0 },
      experienceYears: 5,
      trainingHours: 40,
      requireEligibility: true,
      minIpcrfRecords: 3
    },
    weights: { performance: 0.25, experience: 0.40, training: 0.10, education: 0.25, achievement: 0 }
  },
  {
    key: "MT3_MT5",
    label: "Master Teacher III / IV / V",
    positions: ["MT3", "MT4", "MT5"],
    requirements: {
      education: { minLevel: "Master's Degree", minUnits: 0 },
      experienceYears: 5,
      trainingHours: 40,
      requireEligibility: true,
      minIpcrfRecords: 3
    },
    weights: { performance: 0.20, experience: 0.45, training: 0.05, education: 0.30, achievement: 0 }
  }
];

const ACHIEVEMENT_POINTS = {
  maxPoints: DEFAULT_CAPS.achievementPoints,
  levelWeights: {
    International: 6,
    National: 5,
    Regional: 4,
    Division: 3,
    District: 2,
    School: 1
  },
  fallbackPoints: 2
};

function normalizeCode(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : null;
}

function findPositionGroup(positionCode) {
  const normalized = normalizeCode(positionCode);
  if (!normalized) return null;
  return POSITION_GROUPS.find((group) => group.positions.includes(normalized)) || null;
}

module.exports = {
  EDUCATION_LEVEL_ORDER,
  DEFAULT_CAPS,
  POSITION_GROUPS,
  ACHIEVEMENT_POINTS,
  findPositionGroup
};
