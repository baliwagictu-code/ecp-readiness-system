const AUTH_KEYS = ["token", "role", "userId", "userEmail", "currentPositionCode"];

function migrateKey(key) {
  const sessionValue = sessionStorage.getItem(key);
  if (sessionValue != null) return sessionValue;

  const localValue = localStorage.getItem(key);
  if (localValue != null) {
    sessionStorage.setItem(key, localValue);
    localStorage.removeItem(key);
    return localValue;
  }
  return null;
}

export function getAuthItem(key) {
  return migrateKey(key);
}

export function getAuthToken() {
  return migrateKey("token");
}

export function getAuthRole() {
  return migrateKey("role");
}

export function getAuthUserId() {
  return migrateKey("userId");
}

export function getAuthEmail() {
  return migrateKey("userEmail");
}

export function getCurrentPositionCode() {
  return migrateKey("currentPositionCode") || "";
}

export function setCurrentPositionCode(value) {
  if (value == null) {
    sessionStorage.removeItem("currentPositionCode");
    localStorage.removeItem("currentPositionCode");
    return;
  }
  const normalized = String(value);
  sessionStorage.setItem("currentPositionCode", normalized);
  localStorage.removeItem("currentPositionCode");
}

export function setAuthSession(user, token) {
  // Clear any previous auth data to avoid cross-tab bleed
  clearAuthSession();

  sessionStorage.setItem("token", token);
  sessionStorage.setItem("role", user.role);
  sessionStorage.setItem("userId", String(user.id));
  sessionStorage.setItem("userEmail", user.email || "");
  if (user.positionCode) {
    sessionStorage.setItem("currentPositionCode", user.positionCode);
  }
}

export function clearAuthSession() {
  AUTH_KEYS.forEach((key) => {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  });
}
