const POSITION_META = [
  { code: "T1", label: "Teacher I", careerStage: "Stage I", stageOrder: 1, salaryGrade: 11 },
  { code: "T2", label: "Teacher II", careerStage: "Stage I", stageOrder: 1, salaryGrade: 12 },
  { code: "T3", label: "Teacher III", careerStage: "Stage I", stageOrder: 1, salaryGrade: 13 },
  { code: "T4", label: "Teacher IV", careerStage: "Stage II", stageOrder: 2, salaryGrade: 14 },
  { code: "T5", label: "Teacher V", careerStage: "Stage II", stageOrder: 2, salaryGrade: 15 },
  { code: "T6", label: "Teacher VI", careerStage: "Stage II", stageOrder: 2, salaryGrade: 16 },
  { code: "T7", label: "Teacher VII", careerStage: "Stage II", stageOrder: 2, salaryGrade: 17 },
  { code: "MT1", label: "Master Teacher I", careerStage: "Stage III", stageOrder: 3, salaryGrade: 18 },
  { code: "MT2", label: "Master Teacher II", careerStage: "Stage III", stageOrder: 3, salaryGrade: 19 },
  { code: "MT3", label: "Master Teacher III", careerStage: "Stage IV", stageOrder: 4, salaryGrade: 20 },
  { code: "MT4", label: "Master Teacher IV", careerStage: "Stage IV", stageOrder: 4, salaryGrade: 21 },
  { code: "MT5", label: "Master Teacher V", careerStage: "Stage IV", stageOrder: 4, salaryGrade: 22 }
];

export const POSITION_TITLES = POSITION_META.map(({ code, label }) => ({ code, label }));

const CODE_LOOKUP = POSITION_META.reduce((acc, item) => {
  acc[item.code] = item.label;
  return acc;
}, {});

const LABEL_LOOKUP = POSITION_META.reduce((acc, item) => {
  acc[item.label.toLowerCase()] = item.code;
  return acc;
}, {});

const META_LOOKUP = POSITION_META.reduce((acc, item) => {
  acc[item.code] = item;
  return acc;
}, {});

export const POSITION_TITLE_OPTIONS = POSITION_TITLES.map((item) => ({
  value: item.code,
  label: `${item.label} (${item.code})`
}));

export function getPositionMeta(code) {
  if (!code) return null;
  return META_LOOKUP[code] || null;
}

export function getNextHigherPosition(code) {
  const sorted = [...POSITION_META].sort((a, b) => a.salaryGrade - b.salaryGrade);
  if (!code) return sorted[0]?.code || null;
  const idx = sorted.findIndex((item) => item.code === code);
  if (idx === -1) return sorted[0]?.code || null;
  return sorted[idx + 1]?.code || sorted[idx]?.code || null;
}

export function evaluateTargetSelection(currentCode, targetCode) {
  const current = getPositionMeta(currentCode);
  const target = getPositionMeta(targetCode);
  const messages = [];

  if (!target) {
    return { isValid: false, messages: ["Select a target position."], current, target };
  }

  if (!current) {
    return { isValid: true, messages: [], current, target };
  }

  const gradeGap = (target.salaryGrade || 0) - (current.salaryGrade || 0);
  const stageGap = (target.stageOrder || 0) - (current.stageOrder || 0);

  if (gradeGap <= 0) {
    messages.push("Target must be higher than your current position.");
  }

  if (gradeGap > 3) {
    messages.push("Target exceeds the 3-salary-grade promotion limit.");
  }

  if (stageGap > 1) {
    messages.push("Target skips an ECP career stage. Move one stage at a time.");
  }

  return { isValid: messages.length === 0, messages, current, target };
}

export function getPositionLabel(code) {
  if (!code) return null;
  return CODE_LOOKUP[code] || null;
}

export function getPositionCodeFromLabel(label) {
  if (!label) return null;
  return LABEL_LOOKUP[label.toLowerCase()] || null;
}
