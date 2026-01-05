const POSITION_TITLES = [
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

function normalizeKey(value) {
  if (!value || typeof value !== "string") {
    return null;
  }
  return value.trim().toUpperCase();
}

const POSITION_BY_CODE = POSITION_TITLES.reduce((acc, item) => {
  acc[normalizeKey(item.code)] = item;
  return acc;
}, {});

const POSITION_BY_LABEL = POSITION_TITLES.reduce((acc, item) => {
  acc[normalizeKey(item.label)] = item;
  return acc;
}, {});

function findPositionByCode(code) {
  const key = normalizeKey(code);
  return key ? POSITION_BY_CODE[key] || null : null;
}

function findPositionByLabel(label) {
  const key = normalizeKey(label);
  return key ? POSITION_BY_LABEL[key] || null : null;
}

function resolvePosition({ code, label }) {
  return findPositionByCode(code) || findPositionByLabel(label) || null;
}

function attachPositionMeta(record, { labelKey = "positionTitle", codeKey = "positionCode" } = {}) {
  if (!record || typeof record !== "object") {
    return record;
  }

  const existingCode = record[codeKey];
  const existingLabel = record[labelKey];
  const meta = resolvePosition({ code: existingCode, label: existingLabel });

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
  POSITION_TITLES,
  POSITION_CODES: POSITION_TITLES.map((item) => item.code),
  POSITION_LABELS: POSITION_TITLES.map((item) => item.label),
  findPositionByCode,
  findPositionByLabel,
  resolvePosition,
  attachPositionMeta
};
