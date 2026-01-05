const GRADE_LEVELS = [
  { code: "ES", label: "Elementary School" },
  { code: "JHS", label: "Junior High School" },
  { code: "SHS", label: "Senior High School" },
  { code: "SPED", label: "Special Education" },
  { code: "ALS", label: "Alternative Learning System" }
];

function normalizeKey(value) {
  if (!value || typeof value !== "string") {
    return null;
  }
  return value.trim().toUpperCase();
}

const GRADE_LEVEL_BY_CODE = GRADE_LEVELS.reduce((acc, item) => {
  acc[normalizeKey(item.code)] = item;
  return acc;
}, {});

const GRADE_LEVEL_BY_LABEL = GRADE_LEVELS.reduce((acc, item) => {
  acc[normalizeKey(item.label)] = item;
  return acc;
}, {});

function findGradeLevelByCode(code) {
  const key = normalizeKey(code);
  return key ? GRADE_LEVEL_BY_CODE[key] || null : null;
}

function findGradeLevelByLabel(label) {
  const key = normalizeKey(label);
  return key ? GRADE_LEVEL_BY_LABEL[key] || null : null;
}

function resolveGradeLevel({ code, label }) {
  return findGradeLevelByCode(code) || findGradeLevelByLabel(label) || null;
}

function attachGradeLevelMeta(record, { labelKey = "gradeLevel", codeKey = "gradeLevelCode" } = {}) {
  if (!record || typeof record !== "object") {
    return record;
  }

  const existingCode = record[codeKey];
  const existingLabel = record[labelKey];
  const meta = resolveGradeLevel({ code: existingCode, label: existingLabel });

  if (!meta) {
    return {
      ...record,
      [labelKey]: existingLabel != null ? existingLabel : null,
      [codeKey]: existingCode != null ? existingCode : null
    };
  }

  return {
    ...record,
    [labelKey]: meta.label,
    [codeKey]: meta.code
  };
}

module.exports = {
  GRADE_LEVELS,
  GRADE_LEVEL_CODES: GRADE_LEVELS.map((item) => item.code),
  GRADE_LEVEL_LABELS: GRADE_LEVELS.map((item) => item.label),
  findGradeLevelByCode,
  findGradeLevelByLabel,
  resolveGradeLevel,
  attachGradeLevelMeta
};
