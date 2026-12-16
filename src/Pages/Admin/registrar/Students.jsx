import { useCallback, useMemo, useRef, useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import api from "../../../utils/api";
import StudentFees from "../../../components/Admin/StudentFees";
import {
  Avatar, Button, Card, ConfirmDialog, DataTable, Drawer, EmptyState, ErrorState, Field, Input, Select, SearchInput,
  StatusChip, Tabs, fmt, useDebounced,
} from "../../../components/ui";
import { fullName, idOf, isEmail, levelOptions } from "./helpers";

const PAGE = 50;
const SORTS = {
  newest: { label: "Newest first", fn: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0) },
  name: { label: "Name A to Z", fn: (a, b) => fullName(a).localeCompare(fullName(b)) },
  id: { label: "Student ID", fn: (a, b) => String(a.studentId).localeCompare(String(b.studentId), undefined, { numeric: true }) },
  level: { label: "Level", fn: (a, b) => Number(a.level) - Number(b.level) || fullName(a).localeCompare(fullName(b)) },
};

function StudentForm({ student, students, departments, levels, busy, onSubmit, onCancel }) {
  const editing = !!student;
  const [f, setF] = useState({
    firstName: student?.firstName || "",
    lastName: student?.lastName || "",
    email: student?.email || "",
    studentId: student?.studentId || "",
    department: student?.department || departments[0] || "",
    level: student?.level || "100",
    status: student?.status || "active",
  });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!f.firstName.trim()) next.firstName = "Enter the first name";
    if (!f.lastName.trim()) next.lastName = "Enter the last name";
    if (!f.email.trim()) next.email = "Enter an email address";
    else if (!isEmail(f.email.trim())) next.email = "Enter a valid email address, like name@example.com";
    if (!editing) {
      const sid = f.studentId.trim().toUpperCase();
      if (!sid) next.studentId = "Enter the student ID";
      else if (students.some((s) => String(s.studentId).toUpperCase() === sid)) next.studentId = "Another student already has this ID";
    }
    const mail = f.email.trim().toLowerCase();
    if (!next.email && students.some((s) => idOf(s) !== idOf(student) && String(s.email).toLowerCase() === mail)) {
      next.email = "Another student already uses this email";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      email: mail,
      department: f.department.trim() || undefined,
      level: Number(f.level),
      ...(editing ? { status: f.status } : { studentId: f.studentId.trim().toUpperCase() }),
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" required error={errors.firstName}>
          {(id) => <Input id={id} value={f.firstName} onChange={set("firstName")} maxLength={80} autoComplete="off" />}
        </Field>
        <Field label="Last name" required error={errors.lastName}>
          {(id) => <Input id={id} value={f.lastName} onChange={set("lastName")} maxLength={80} autoComplete="off" />}
        </Field>
        <Field label="Email" required error={errors.email} hint={editing ? undefined : "Login details are sent here."} className="sm:col-span-2">
          {(id) => <Input id={id} type="email" value={f.email} onChange={set("email")} autoComplete="off" />}
        </Field>
        <Field label="Student ID" required error={errors.studentId} hint={editing ? "The ID cannot be changed after the student is added." : undefined}>
          {(id) => <Input id={id} value={f.studentId} onChange={set("studentId")} disabled={editing} maxLength={40} autoComplete="off" />}
        </Field>
        <Field label="Level" required>
          {(id) => <Select id={id} value={f.level} onChange={set("level")}>{levels.map((l) => <option key={l} value={l}>{l}</option>)}</Select>}
        </Field>
        <Field label="Department">
          {(id) => (
            <>
              <Input id={id} list="registrar-departments" value={f.department} onChange={set("department")} maxLength={80} />
              <datalist id="registrar-departments">{departments.map((d) => <option key={d} value={d} />)}</datalist>
            </>
          )}
        </Field>
        {editing && (
          <Field label="Status">
            {(id) => (
              <Select id={id} value={f.status} onChange={set("status")}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            )}
          </Field>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2 pt-2">
        <Button type="button" onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="primary" loading={busy}>{editing ? "Save changes" : "Add student"}</Button>
      </div>
    </form>
  );
}

function StudentCourses({ rows }) {
  if (!rows.length) return <EmptyState title="No registrations" body="This student has not registered for any course yet." />;
  return (
    <ul className="divide-y divide-line rounded-lg border border-line">
      {rows.map((r) => (
        <li key={r._id} className="flex items-center justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{r.code} <span className="font-normal text-muted">{r.name}</span></p>
            <p className="text-xs text-muted">Requested {fmt.date(r.registrationDate)}</p>
          </div>
          <StatusChip status={r.status} />
        </li>
      ))}
    </ul>
  );
}

function StudentDrawer({ drawer, onClose, students, enrollments, departments, levels, busy, write, onCreds, dark }) {
  const isNew = drawer === "new";
  const student = isNew ? null : students.find((s) => idOf(s) === drawer) || null;
  const [tab, setTab] = useState("details");
  const [confirm, setConfirm] = useState(null); // "toggle" | "delete"
  const confirmOpen = useRef(false);
  confirmOpen.current = !!confirm;
  const close = useCallback(() => {
    if (!confirmOpen.current) onClose();
  }, [onClose]);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  const save = async (body) => {
    const res = await write(
      () => (isNew ? api.post("/registrar/student", body) : api.put(`/registrar/student/${idOf(student)}`, body)),
      (r) => r.data?.message || "Saved",
    );
    if (!res) return;
    if (isNew && res.data?.emailSent === false && res.data?.tempPassword) {
      onCreds({ tempPassword: res.data.tempPassword, studentId: body.studentId, name: `${body.firstName} ${body.lastName}` });
    }
    onClose();
  };
  const toggle = async () => {
    const next = student.status === "inactive" ? "active" : "inactive";
    const ok = await write(() => api.put(`/registrar/student/${idOf(student)}`, { status: next }), next === "active" ? "Student reactivated" : "Student deactivated");
    if (ok) setConfirm(null);
  };
  const remove = async () => {
    const ok = await write(() => api.delete(`/registrar/student/${idOf(student)}`), "Student deleted");
    if (ok) {
      setConfirm(null);
      onClose();
    }
  };

  const mine = student ? enrollments.filter((e) => e.studentId === student.studentId) : [];
  const open = !!drawer && (isNew || !!student);
  const tabs = [
    { id: "details", label: "Details" },
    { id: "courses", label: "Courses", count: mine.length },
    { id: "fees", label: "Fees" },
  ];

  return (
    <>
      <Drawer
        open={open}
        onClose={close}
        dark={dark}
        title={isNew ? "Add student" : fullName(student)}
        description={isNew ? "A temporary password is emailed to the student." : `${student?.studentId} · level ${student?.level}`}
        width="max-w-2xl"
      >
        {isNew ? (
          <StudentForm students={students} departments={departments} levels={levels} busy={busy} onSubmit={save} onCancel={onClose} />
        ) : student ? (
          <div className="space-y-5">
            <Tabs tabs={tabs} value={tab} onChange={setTab} />
            {tab === "details" && (
              <div className="space-y-6">
                <StudentForm key={`${idOf(student)}-${student.status}`} student={student} students={students} departments={departments} levels={levels} busy={busy} onSubmit={save} onCancel={onClose} />
                <div className="space-y-3 border-t border-line pt-5">
                  <h3 className="text-sm font-semibold text-ink">Account actions</h3>
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={busy} onClick={() => setConfirm("toggle")}>{student.status === "inactive" ? "Reactivate student" : "Deactivate student"}</Button>
                    <Button variant="danger" icon={Trash2} disabled={busy} onClick={() => setConfirm("delete")}>Delete student</Button>
                  </div>
                </div>
              </div>
            )}
            {tab === "courses" && <StudentCourses rows={mine} />}
            {tab === "fees" && <StudentFees student={student} />}
          </div>
        ) : null}
      </Drawer>
      <ConfirmDialog
        open={confirm === "toggle" && !!student}
        onClose={closeConfirm}
        dark={dark}
        tone={student?.status === "inactive" ? "success" : "danger"}
        title={student?.status === "inactive" ? "Reactivate this student?" : "Deactivate this student?"}
        body={student ? `${fullName(student)} will be marked ${student.status === "inactive" ? "active" : "inactive"}. Their records are kept.` : ""}
        confirmLabel={student?.status === "inactive" ? "Reactivate" : "Deactivate"}
        onConfirm={toggle}
      />
      <ConfirmDialog
        open={confirm === "delete" && !!student}
        onClose={closeConfirm}
        dark={dark}
        title="Delete this student?"
        body={student ? `${fullName(student)} and all their course registrations will be removed, and seats they hold are released. This cannot be undone. To keep the records, deactivate the student instead.` : ""}
        confirmLabel="Delete student"
        onConfirm={remove}
      />
    </>
  );
}

export default function Students({ res, students, enrollments, departments, drawer, setDrawer, busy, write, onCreds, dark }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [limit, setLimit] = useState(PAGE);
  const q = useDebounced(query.trim().toLowerCase());

  const levels = useMemo(() => levelOptions(students.map((s) => s.level)), [students]);
  const counts = useMemo(() => {
    const m = {};
    enrollments.forEach((e) => {
      if (e.status === "approved") m[e.studentId] = (m[e.studentId] || 0) + 1;
    });
    return m;
  }, [enrollments]);

  const rows = useMemo(
    () =>
      students
        .filter((s) => (level === "all" || String(s.level) === level) && (status === "all" || s.status === status))
        .filter((s) => !q || `${fullName(s)} ${s.studentId} ${s.email}`.toLowerCase().includes(q))
        .sort(SORTS[sort].fn),
    [students, level, status, q, sort],
  );
  const closeDrawer = useCallback(() => setDrawer(null), [setDrawer]);

  const columns = [
    {
      key: "name",
      header: "Student",
      render: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={fullName(s)} size={32} />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{fullName(s)}</p>
            <p className="truncate text-xs text-muted">{s.email}</p>
          </div>
        </div>
      ),
    },
    { key: "studentId", header: "Student ID", render: (s) => <span className="font-mono text-xs">{s.studentId}</span> },
    { key: "level", header: "Level", render: (s) => s.level },
    { key: "courses", header: "Courses", render: (s) => counts[s.studentId] || 0 },
    { key: "status", header: "Status", render: (s) => <StatusChip status={s.status} /> },
    { key: "added", header: "Added", render: (s) => <span className="text-muted">{fmt.date(s.createdAt)}</span> },
    {
      key: "open",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      render: (s) => (
        <Button size="sm" onClick={(e) => { e.stopPropagation(); setDrawer(idOf(s)); }} aria-label={`Open ${fullName(s)}`}>Open</Button>
      ),
    },
  ];

  const filtered = query || level !== "all" || status !== "all";
  const loading = res.loading && res.data === null;
  return (
    <>
      <Card
        flush
        title="Students"
        description={loading ? undefined : `${rows.length} of ${students.length} shown`}
        action={<Button variant="primary" icon={UserPlus} onClick={() => setDrawer("new")}>Add student</Button>}
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput className="min-w-[220px] flex-1" value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search by name, ID or email" />
          <Select aria-label="Filter by level" className="w-auto" value={level} onChange={(e) => { setLevel(e.target.value); setLimit(PAGE); }}>
            <option value="all">All levels</option>
            {levels.map((l) => <option key={l} value={l}>Level {l}</option>)}
          </Select>
          <Select aria-label="Filter by status" className="w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setLimit(PAGE); }}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Select aria-label="Sort students" className="w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
        </div>
        {res.error && res.data === null ? (
          <ErrorState message={res.error} onRetry={res.reload} />
        ) : (
          <DataTable
            columns={columns}
            rows={rows.slice(0, limit)}
            loading={loading}
            onRowClick={(s) => setDrawer(idOf(s))}
            empty={
              <EmptyState
                title={filtered ? "No students match" : "No students yet"}
                body={filtered ? "Clear the search or filters to see everyone." : "Add the first student to get started."}
                action={!filtered && <Button variant="primary" icon={UserPlus} onClick={() => setDrawer("new")}>Add student</Button>}
              />
            }
          />
        )}
        {rows.length > limit && (
          <div className="border-t border-line p-3 text-center">
            <Button size="sm" onClick={() => setLimit((n) => n + PAGE)}>Show {Math.min(PAGE, rows.length - limit)} more</Button>
          </div>
        )}
      </Card>
      <StudentDrawer
        key={drawer || "closed"}
        drawer={drawer}
        onClose={closeDrawer}
        students={students}
        enrollments={enrollments}
        departments={departments}
        levels={levels}
        busy={busy}
        write={write}
        onCreds={onCreds}
        dark={dark}
      />
    </>
  );
}
