export const GRADE_LEVELS = [
  { code: "ES", label: "Elementary School" },
  { code: "JHS", label: "Junior High School" },
  { code: "SHS", label: "Senior High School" },
  { code: "SPED", label: "Special Education" },
  { code: "ALS", label: "Alternative Learning System" }
];

const CODE_LOOKUP = GRADE_LEVELS.reduce((acc, item) => {
  acc[item.code] = item.label;
  return acc;
}, {});

const LABEL_LOOKUP = GRADE_LEVELS.reduce((acc, item) => {
  acc[item.label.toLowerCase()] = item.code;
  return acc;
}, {});

export const GRADE_LEVEL_OPTIONS = GRADE_LEVELS.map((item) => ({
  value: item.code,
  label: `${item.label} (${item.code})`
}));

export function getGradeLevelLabel(code) {
  if (!code) return null;
  return CODE_LOOKUP[code] || null;
}

export function getGradeLevelCodeFromLabel(label) {
  if (!label) return null;
  return LABEL_LOOKUP[label.toLowerCase()] || null;
}
