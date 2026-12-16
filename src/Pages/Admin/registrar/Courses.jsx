import { useCallback, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import api from "../../../utils/api";
import {
  Button, Card, Chip, ConfirmDialog, DataTable, EmptyState, ErrorState, Field, Input, Modal, SearchInput, Select, useDebounced,
} from "../../../components/ui";
import { CapacityBar } from "./shared";
import { SEMESTERS, idOf, levelOptions } from "./helpers";

function CourseModal({ course, lecturers, departments, levels, busy, write, onClose, dark }) {
  const editing = !!(course && course !== "new");
  const c = editing ? course : null;
  const [f, setF] = useState({
    code: c?.code || "",
    name: c?.title || c?.name || "",
    department: c?.department || departments[0] || "",
    level: c?.level || "100",
    credits: c?.units ?? 3,
    lecturer: c?.lecturerId || "",
    capacity: c?.capacity ?? 100,
    semester: c?.semester || SEMESTERS[0],
  });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const enrolled = c?.enrolledCount || 0;
  const lecturerList = lecturers.data || [];

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!f.code.trim()) next.code = "Enter the course code";
    if (!f.name.trim()) next.name = "Enter the course name";
    if (!f.department.trim()) next.department = "Enter the department";
    const cap = Number(f.capacity);
    if (!Number.isInteger(cap) || cap < 1) next.capacity = "Enter a whole number of seats, at least 1";
    else if (cap < enrolled) next.capacity = `${enrolled} students are already enrolled, so capacity cannot be lower than that`;
    const cr = Number(f.credits);
    if (!Number.isInteger(cr) || cr < 1 || cr > 20) next.credits = "Enter credits between 1 and 20";
    if (!f.lecturer) next.lecturer = "Choose a lecturer";
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = {
      code: f.code.trim().toUpperCase(),
      name: f.name.trim(),
      department: f.department.trim(),
      level: Number(f.level),
      semester: f.semester,
      capacity: cap,
      credits: cr,
      lecturer: f.lecturer,
    };
    const ok = await write(
      () => (editing ? api.put(`/registrar/course/${idOf(c)}`, body) : api.post("/registrar/course", body)),
      (r) => r.data?.message || "Saved",
    );
    if (ok) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      dark={dark}
      title={editing ? `Edit ${c.code}` : "Add course"}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="course-form" variant="primary" loading={busy}>{editing ? "Save changes" : "Add course"}</Button>
        </>
      }
    >
      <form id="course-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Course code" required error={errors.code}>
          {(id) => <Input id={id} value={f.code} onChange={set("code")} maxLength={20} placeholder="NUR101" autoComplete="off" />}
        </Field>
        <Field label="Course name" required error={errors.name}>
          {(id) => <Input id={id} value={f.name} onChange={set("name")} maxLength={160} autoComplete="off" />}
        </Field>
        <Field label="Department" required error={errors.department}>
          {(id) => (
            <>
              <Input id={id} list="course-departments" value={f.department} onChange={set("department")} maxLength={80} />
              <datalist id="course-departments">{departments.map((d) => <option key={d} value={d} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Lecturer" required error={errors.lecturer || (lecturers.error && !lecturerList.length ? "Could not load lecturers. Reload the page and try again." : undefined)}>
          {(id) => (
            <Select id={id} value={f.lecturer} onChange={set("lecturer")}>
              <option value="">{lecturers.loading && !lecturers.data ? "Loading lecturers" : "Choose a lecturer"}</option>
              {lecturerList.map((l) => <option key={l.id} value={l.id}>{l.name}{l.department ? ` · ${l.department}` : ""}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Level" required>
          {(id) => <Select id={id} value={f.level} onChange={set("level")}>{levels.map((l) => <option key={l} value={l}>{l}</option>)}</Select>}
        </Field>
        <Field label="Semester" required>
          {(id) => <Select id={id} value={f.semester} onChange={set("semester")}>{SEMESTERS.map((s) => <option key={s} value={s}>{s}</option>)}</Select>}
        </Field>
        <Field label="Credits" required error={errors.credits}>
          {(id) => <Input id={id} type="number" min="1" max="20" value={f.credits} onChange={set("credits")} />}
        </Field>
        <Field label="Capacity" required error={errors.capacity} hint={editing ? `${enrolled} enrolled now` : "Number of seats"}>
          {(id) => <Input id={id} type="number" min="1" value={f.capacity} onChange={set("capacity")} />}
        </Field>
      </form>
    </Modal>
  );
}

export default function Courses({ res, courses, departments, lecturers, busy, write, dark }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [modal, setModal] = useState(null); // "new" | course
  const [removing, setRemoving] = useState(null);
  const q = useDebounced(query.trim().toLowerCase());
  const levels = useMemo(() => levelOptions(courses.map((c) => c.level)), [courses]);
  const closeModal = useCallback(() => setModal(null), []);
  const closeRemove = useCallback(() => setRemoving(null), []);

  const rows = useMemo(
    () =>
      courses
        .filter((c) => level === "all" || String(c.level) === level)
        .filter((c) => !q || `${c.code} ${c.title} ${c.lecturerName} ${c.department}`.toLowerCase().includes(q))
        .sort((a, b) => String(a.code).localeCompare(String(b.code), undefined, { numeric: true })),
    [courses, level, q],
  );

  const remove = async () => {
    const ok = await write(() => api.delete(`/registrar/course/${idOf(removing)}`), "Course deleted");
    if (ok) setRemoving(null);
  };

  const columns = [
    {
      key: "course",
      header: "Course",
      render: (c) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{c.code}</p>
          <p className="truncate text-xs text-muted">{c.title}</p>
        </div>
      ),
    },
    { key: "lecturer", header: "Lecturer", render: (c) => c.lecturerName || <span className="text-muted">Not assigned</span> },
    { key: "term", header: "Level and term", render: (c) => <span className="text-muted">L{c.level} · {c.semester} · {c.units} cr</span> },
    {
      key: "seats",
      header: "Enrolled",
      width: 240,
      render: (c) => (
        <div className="flex items-center gap-2">
          <CapacityBar enrolled={c.enrolledCount} capacity={c.capacity} />
          {c.capacity > 0 && c.enrolledCount >= c.capacity && <Chip tone="danger">Full</Chip>}
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      render: (c) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" icon={Pencil} aria-label={`Edit ${c.code}`} onClick={() => setModal(c)}>Edit</Button>
          <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${c.code}`} className="hover:text-bad" onClick={() => setRemoving(c)} />
        </div>
      ),
    },
  ];

  const loading = res.loading && res.data === null;
  const filtered = query || level !== "all";
  return (
    <>
      <Card
        flush
        title="Courses"
        description={loading ? undefined : `${rows.length} of ${courses.length} shown`}
        action={<Button variant="primary" icon={Plus} onClick={() => setModal("new")}>Add course</Button>}
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput className="min-w-[220px] flex-1" value={query} onChange={setQuery} placeholder="Search by code, name or lecturer" />
          <Select aria-label="Filter by level" className="w-auto" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="all">All levels</option>
            {levels.map((l) => <option key={l} value={l}>Level {l}</option>)}
          </Select>
        </div>
        {res.error && res.data === null ? (
          <ErrorState message={res.error} onRetry={res.reload} />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            loading={loading}
            empty={
              <EmptyState
                title={filtered ? "No courses match" : "No courses yet"}
                body={filtered ? "Clear the search or level filter to see every course." : "Add a course so students can register for it."}
                action={!filtered && <Button variant="primary" icon={Plus} onClick={() => setModal("new")}>Add course</Button>}
              />
            }
          />
        )}
      </Card>
      {modal && (
        <CourseModal
          key={modal === "new" ? "new" : idOf(modal)}
          course={modal}
          lecturers={lecturers}
          departments={departments}
          levels={levels}
          busy={busy}
          write={write}
          onClose={closeModal}
          dark={dark}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onClose={closeRemove}
        dark={dark}
        title="Delete this course?"
        body={
          removing
            ? `${removing.code} ${removing.title} will be removed together with its ${removing.enrolledCount ? `${removing.enrolledCount} enrolled student${removing.enrolledCount === 1 ? "" : "s"} and all other` : "pending and rejected"} registrations. Any live class for it will end. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete course"
        onConfirm={remove}
      />
    </>
  );
}
