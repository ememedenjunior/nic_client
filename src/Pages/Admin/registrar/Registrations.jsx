import { useCallback, useMemo, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import api from "../../../utils/api";
import {
  Button, Card, Chip, ConfirmDialog, DataTable, EmptyState, ErrorState, Field, Input, Modal, SearchInput, Select, StatusChip, Tabs, fmt, useDebounced,
} from "../../../components/ui";
import { idOf } from "./helpers";

function RegisterModal({ students, courses, busy, write, onClose, dark }) {
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [errors, setErrors] = useState({});
  const active = useMemo(() => students.filter((s) => s.status !== "inactive"), [students]);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    const sid = studentId.trim().toUpperCase();
    const match = active.find((s) => String(s.studentId).toUpperCase() === sid);
    if (!sid) next.studentId = "Enter or pick a student ID";
    else if (!match) next.studentId = "No active student has that ID";
    if (!courseId) next.courseId = "Choose a course";
    setErrors(next);
    if (Object.keys(next).length) return;
    const ok = await write(() => api.post("/registrar/registration", { studentId: match.studentId, courseId }), (r) => r.data?.message || "Registration created");
    if (ok) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      dark={dark}
      size="sm"
      title="Register a student"
      description="The registration is approved straight away and takes a seat."
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="register-form" variant="primary" loading={busy}>Register</Button>
        </>
      }
    >
      <form id="register-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Student ID" required error={errors.studentId} hint="Start typing an ID, or choose from the list.">
          {(id) => (
            <>
              <Input id={id} list="register-students" value={studentId} onChange={(e) => setStudentId(e.target.value)} autoComplete="off" />
              <datalist id="register-students">
                {active.map((s) => <option key={idOf(s)} value={s.studentId}>{`${s.firstName} ${s.lastName}`}</option>)}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Course" required error={errors.courseId}>
          {(id) => (
            <Select id={id} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">Choose a course</option>
              {courses.map((c) => {
                const full = c.capacity > 0 && c.enrolledCount >= c.capacity;
                return (
                  <option key={idOf(c)} value={idOf(c)} disabled={full}>
                    {c.code} {c.title} ({full ? "full" : `${c.capacity - c.enrolledCount} seats left`})
                  </option>
                );
              })}
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}

export default function Registrations({ res, enrollments, students, courses, busy, write, onDecide, dark }) {
  const [tab, setTab] = useState("pending");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(() => new Set());
  const [bulk, setBulk] = useState(null); // {status, rows}
  const [registering, setRegistering] = useState(false);
  const q = useDebounced(query.trim().toLowerCase());
  const closeRegister = useCallback(() => setRegistering(false), []);
  const closeBulk = useCallback(() => setBulk(null), []);

  const courseById = useMemo(() => new Map(courses.map((c) => [idOf(c), c])), [courses]);
  const counts = useMemo(() => {
    const m = { pending: 0, approved: 0, rejected: 0 };
    enrollments.forEach((e) => {
      if (m[e.status] !== undefined) m[e.status] += 1;
    });
    return m;
  }, [enrollments]);

  const rows = useMemo(
    () =>
      enrollments
        .filter((e) => e.status === tab)
        .filter((e) => !q || `${e.student} ${e.studentId} ${e.code} ${e.name}`.toLowerCase().includes(q)),
    [enrollments, tab, q],
  );
  const full = (e) => {
    const c = courseById.get(e.courseId);
    return !!c && c.capacity > 0 && c.enrolledCount >= c.capacity;
  };
  const visiblePicked = rows.filter((r) => picked.has(r._id));
  const allPicked = rows.length > 0 && visiblePicked.length === rows.length;
  const toggle = (id) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () => setPicked(allPicked ? new Set() : new Set(rows.map((r) => r._id)));
  const changeTab = (t) => {
    setTab(t);
    setPicked(new Set());
  };
  const decide = async (list, status) => {
    await onDecide(list, status);
    setPicked(new Set());
  };

  const verb = { pending: null, approved: ["Revoke", "rejected", "ghost"], rejected: ["Approve", "approved", "secondary"] }[tab];
  const columns = [
    {
      key: "pick",
      header: <input type="checkbox" aria-label="Select all shown" checked={allPicked} onChange={toggleAll} className="h-4 w-4" />,
      width: 44,
      render: (r) => <input type="checkbox" aria-label={`Select ${r.student} for ${r.code}`} checked={picked.has(r._id)} onChange={() => toggle(r._id)} className="h-4 w-4" />,
    },
    {
      key: "student",
      header: "Student",
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.student}</p>
          <p className="font-mono text-xs text-muted">{r.studentId}</p>
        </div>
      ),
    },
    {
      key: "course",
      header: "Course",
      render: (r) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{r.code}</p>
          <p className="truncate text-xs text-muted">{r.name}</p>
        </div>
      ),
    },
    { key: "when", header: "Requested", render: (r) => <span className="text-muted">{fmt.ago(r.registrationDate)}</span> },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <span className="inline-flex items-center gap-2">
          <StatusChip status={r.status} />
          {r.status !== "approved" && full(r) && <Chip tone="danger">Course full</Chip>}
        </span>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      render: (r) =>
        tab === "pending" ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="success" icon={Check} disabled={busy || full(r)} title={full(r) ? "This course has no seats left" : undefined} onClick={() => decide([r], "approved")}>Approve</Button>
            <Button size="sm" icon={X} disabled={busy} onClick={() => decide([r], "rejected")}>Reject</Button>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant={verb[2]}
              disabled={busy || (verb[1] === "approved" && full(r))}
              onClick={() => (verb[1] === "rejected" ? setBulk({ status: "rejected", rows: [r] }) : decide([r], "approved"))}
            >
              {verb[0]}
            </Button>
          </div>
        ),
    },
  ];

  const tabs = [
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "approved", label: "Approved", count: counts.approved },
    { id: "rejected", label: "Rejected", count: counts.rejected },
  ];
  const emptyBody = {
    pending: "New registration requests from students will show up here.",
    approved: "Approved registrations will be listed here.",
    rejected: "Rejected registrations will be listed here.",
  }[tab];
  const loading = res.loading && res.data === null;

  return (
    <>
      <Card
        flush
        title="Registrations"
        description="Review course requests and register students directly."
        action={<Button variant="primary" icon={Plus} onClick={() => setRegistering(true)}>Register a student</Button>}
      >
        <Tabs tabs={tabs} value={tab} onChange={changeTab} className="px-3" />
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput className="min-w-[220px] flex-1" value={query} onChange={setQuery} placeholder="Search by student, ID or course" />
          {visiblePicked.length > 0 && (
            <div className="flex items-center gap-2" role="group" aria-label="Bulk actions">
              <span className="text-sm text-muted">{visiblePicked.length} selected</span>
              {tab !== "approved" && (
                <Button size="sm" variant="success" icon={Check} disabled={busy} onClick={() => setBulk({ status: "approved", rows: visiblePicked })}>Approve selected</Button>
              )}
              {tab !== "rejected" && (
                <Button size="sm" variant="danger" icon={X} disabled={busy} onClick={() => setBulk({ status: "rejected", rows: visiblePicked })}>Reject selected</Button>
              )}
            </div>
          )}
        </div>
        {res.error && res.data === null ? (
          <ErrorState message={res.error} onRetry={res.reload} />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            empty={<EmptyState title={q ? "No registrations match" : `No ${tab} registrations`} body={q ? "Clear the search to see all of them." : emptyBody} />}
          />
        )}
      </Card>
      {registering && <RegisterModal students={students} courses={courses} busy={busy} write={write} onClose={closeRegister} dark={dark} />}
      <ConfirmDialog
        open={!!bulk}
        onClose={closeBulk}
        dark={dark}
        tone={bulk?.status === "approved" ? "success" : "danger"}
        title={bulk ? `${bulk.status === "approved" ? "Approve" : "Reject"} ${bulk.rows.length} registration${bulk.rows.length === 1 ? "" : "s"}?` : ""}
        body={
          bulk
            ? bulk.status === "approved"
              ? "Each approved student takes a seat. Registrations for a full course will be skipped and reported."
              : "Rejected students lose any seat they hold. You can approve them again later."
            : ""
        }
        confirmLabel={bulk?.status === "approved" ? "Approve" : "Reject"}
        onConfirm={async () => {
          await decide(bulk.rows, bulk.status);
          setBulk(null);
        }}
      />
    </>
  );
}

