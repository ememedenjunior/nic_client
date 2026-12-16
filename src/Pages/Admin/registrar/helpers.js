export const LEVELS = ["100", "200", "300", "400", "500"];
export const SEMESTERS = ["First", "Second"];

export const fullName = (s) => `${s?.firstName || ""} ${s?.lastName || ""}`.trim() || s?.studentId || "";
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const idOf = (x) => String(x?._id || x?.id || "");

// Level options: the standard levels plus any level already present in the data
export const levelOptions = (extra = []) =>
  [...new Set([...LEVELS, ...extra.filter(Boolean).map(String)])].sort((a, b) => Number(a) - Number(b));

