export const POSITION_TITLES = [
  { code: "T1", label: "Teacher I" },
  { code: "T2", label: "Teacher II" },
  { code: "T3", label: "Teacher III" },
  { code: "T4", label: "Teacher IV" },
  { code: "T5", label: "Teacher V" },
  { code: "T6", label: "Teacher VI" },
  { code: "T7", label: "Teacher VII" },
  { code: "MT1", label: "Master Teacher I" },
  { code: "MT2", label: "Master Teacher II" },
  { code: "MT3", label: "Master Teacher III" },
  { code: "MT4", label: "Master Teacher IV" },
  { code: "MT5", label: "Master Teacher V" }
];

const CODE_LOOKUP = POSITION_TITLES.reduce((acc, item) => {
  acc[item.code] = item.label;
  return acc;
}, {});

const LABEL_LOOKUP = POSITION_TITLES.reduce((acc, item) => {
  acc[item.label.toLowerCase()] = item.code;
  return acc;
}, {});

export const POSITION_TITLE_OPTIONS = POSITION_TITLES.map((item) => ({
  value: item.code,
  label: `${item.label} (${item.code})`
}));

export function getPositionLabel(code) {
  if (!code) return null;
  return CODE_LOOKUP[code] || null;
}

export function getPositionCodeFromLabel(label) {
  if (!label) return null;
  return LABEL_LOOKUP[label.toLowerCase()] || null;
}
