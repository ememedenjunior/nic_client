// Small helpers shared by the HR sections. Nothing here is data: lists such as
// departments are derived from the staff payload by the pages.
export const STATUSES = [
  { id: "active", label: "Active" },
  { id: "on-leave", label: "On leave" },
  { id: "probation", label: "Probation" },
  { id: "terminated", label: "Terminated" },
];
export const TYPES = [
  { id: "teaching", label: "Teaching" },
  { id: "non-teaching", label: "Non-teaching" },
];
export const statusLabel = (s) => STATUSES.find((x) => x.id === s)?.label || s || "–";
export const typeLabel = (t) => TYPES.find((x) => x.id === t)?.label || t || "–";
export const fullName = (s) => `${s.firstName || ""} ${s.lastName || ""}`.trim() || "Unnamed";
export const staffId = (s) => s._id || s.id;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const departmentsOf = (staff) => [...new Set(staff.map((s) => s.department).filter(Boolean))].sort((a, b) => a.localeCompare(b));

const time = (d) => (d ? new Date(d).getTime() || 0 : 0);

export const SORTS = {
  name: { label: "Name, A to Z", fn: (a, b) => fullName(a).localeCompare(fullName(b)) },
  newest: { label: "Hired, newest first", fn: (a, b) => time(b.hireDate) - time(a.hireDate) },
  oldest: { label: "Hired, oldest first", fn: (a, b) => time(a.hireDate) - time(b.hireDate) },
  department: { label: "Department", fn: (a, b) => (a.department || "~").localeCompare(b.department || "~") || fullName(a).localeCompare(fullName(b)) },
};

// Counts items by a key, largest group first
export const tally = (items, keyOf) => {
  const m = new Map();
  items.forEach((i) => {
    const k = keyOf(i) || "Unassigned";
    m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};
