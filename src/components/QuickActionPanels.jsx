// Quick-action panel bodies for the student and teacher dashboards (teacher panels use the ui kit).
// Every panel loads its data from the backend (/academics/*) and writes back
// through it, so what students and lecturers see is always the same data.
import { useCallback, useEffect, useMemo, useState } from "react";
import { FaFilePdf, FaVideo, FaLink, FaFileAlt, FaExternalLinkAlt } from "react-icons/fa";
import {
  ArrowLeft, BookOpen, CalendarCheck, ClipboardCheck, ClipboardList, Clock, ExternalLink, GraduationCap,
  Inbox, Plus, Send, Settings2, Trash2, Users, Video,
} from "lucide-react";
import api, { errorMessage } from "../utils/api";
import useRes, { useAction as useRunner } from "../hooks/useResource";
import {
  Async, Avatar, Button, Card, Chip, ConfirmDialog, DataTable, Drawer, EmptyState, Field, Input, Modal,
  Select, StatusChip, Tabs, Textarea, fmt, useToast,
} from "./ui";

const CURRENCY = import.meta.env.VITE_CURRENCY || "₦";
const money = (n) => `${CURRENCY}${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const todayName = () => DAYS[(new Date().getDay() + 6) % 7];
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "-");
const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "-");

/* ------------------------------- shared bits ------------------------------- */
const useTheme = (dark) =>
  useMemo(
    () => ({
      h: `text-lg font-bold mb-3 ${dark ? "text-white" : "text-gray-900"}`,
      row: `p-3 rounded-lg ${dark ? "bg-gray-700" : "bg-gray-50"}`,
      title: `font-medium ${dark ? "text-white" : "text-gray-900"}`,
      sub: `text-sm ${dark ? "text-gray-400" : "text-gray-500"}`,
      input: `w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500 ${dark ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" : "bg-white border-gray-300 text-gray-900"}`,
      btn: "px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50",
      ghost: `px-3 py-2 rounded-lg border text-sm font-medium ${dark ? "border-gray-600 text-gray-300 hover:bg-gray-700" : "border-gray-300 text-gray-700 hover:bg-gray-50"}`,
    }),
    [dark],
  );

function useApi(url, params) {
  const key = JSON.stringify(params || {});
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const load = useCallback(async () => {
    if (!url) return;
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await api.get(url, { params: JSON.parse(key) });
      setState({ data, loading: false, error: "" });
    } catch (e) {
      setState({ data: null, loading: false, error: errorMessage(e, "Could not load this section") });
    }
  }, [url, key]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

function useFlash() {
  const [flash, setFlash] = useState(null);
  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(null), 3500);
    return () => clearTimeout(t);
  }, [flash]);
  const view = flash && (
    <div className={`mb-4 px-3 py-2 rounded-lg text-sm ${flash.ok ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
      {flash.text}
    </div>
  );
  return [view, (text, ok = true) => setFlash({ text, ok })];
}

// Runs a request, reports the outcome, and refreshes the list on success.
function useAction(setFlash, reload) {
  const [busy, setBusy] = useState(false);
  const run = async (fn, okText) => {
    setBusy(true);
    try {
      await fn();
      if (okText) setFlash(okText, true);
      await reload?.();
      return true;
    } catch (e) {
      setFlash(errorMessage(e, "That did not work. Please try again."), false);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return [busy, run];
}

const Loading = () => <p className="text-sm text-gray-500">Loading…</p>;
const ErrorBox = ({ text, onRetry }) => (
  <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
    {text}{" "}
    <button className="underline font-medium" onClick={onRetry}>Try again</button>
  </div>
);
const Empty = ({ t, children }) => <p className={`${t.sub} py-2`}>{children}</p>;

function Section({ t, title, children, right }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className={t.h}>{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

// Wraps a panel: loading / error / content
function Panel({ res, children }) {
  if (res.loading && !res.data) return <Loading />;
  if (res.error) return <ErrorBox text={res.error} onRetry={res.reload} />;
  return children(res.data);
}

const typeIcon = (type) =>
  type === "PDF" ? <FaFilePdf className="text-red-500" /> : type === "Video" ? <FaVideo className="text-purple-500" /> : type === "Link" ? <FaLink className="text-blue-500" /> : <FaFileAlt className="text-blue-500" />;

const CourseSelect = ({ t, courses, value, onChange }) => (
  <select className={t.input} value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="">Select a course…</option>
    {courses.map((c) => (
      <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
    ))}
  </select>
);

/* ============================== STUDENT PANELS ============================== */
function Materials({ t }) {
  const res = useApi("/academics/materials");
  return (
    <Panel res={res}>
      {({ materials }) =>
        !materials.length ? (
          <Empty t={t}>No materials yet. Your lecturers&apos; notes and resources will appear here.</Empty>
        ) : (
          <div className="space-y-3">
            {materials.map((m) => (
              <a key={m._id} href={m.url} target="_blank" rel="noopener noreferrer" className={`${t.row} flex items-center justify-between hover:opacity-90`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-white/60">{typeIcon(m.type)}</div>
                  <div className="min-w-0">
                    <div className={`${t.title} truncate`}>{m.title}</div>
                    <div className={t.sub}>{m.courseCode} • {m.type} • {fmtDate(m.createdAt)}</div>
                    {m.note && <div className={`${t.sub} truncate`}>{m.note}</div>}
                  </div>
                </div>
                <FaExternalLinkAlt className="text-gray-400 shrink-0 ml-2" />
              </a>
            ))}
          </div>
        )
      }
    </Panel>
  );
}

function SlotRow({ t, s }) {
  return (
    <div className={`${t.row} flex items-center justify-between`}>
      <div>
        <div className={t.title}>{s.title || s.code}</div>
        <div className={t.sub}>{s.code} • {s.type}{s.room ? ` • ${s.room}` : ""}</div>
      </div>
      <div className={`${t.sub} text-right`}>{s.start} - {s.end}</div>
    </div>
  );
}

function OfficeHoursForStudent({ t, setFlash }) {
  const res = useApi("/academics/office-hours");
  const [busy, run] = useAction(setFlash, res.reload);
  const [topic, setTopic] = useState("");
  return (
    <Section t={t} title="Office hours">
      <Panel res={res}>
        {({ hours }) =>
          !hours.length ? (
            <Empty t={t}>Your lecturers have not published office hours yet.</Empty>
          ) : (
            <>
              <input className={`${t.input} mb-3`} placeholder="What would you like to discuss? (optional)" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} />
              <div className="space-y-2">
                {hours.map((h) => (
                  <div key={h._id} className={`${t.row} flex items-center justify-between gap-2`}>
                    <div>
                      <div className={t.title}>{h.lecturerName || "Lecturer"} • {h.day}</div>
                      <div className={t.sub}>{h.start} - {h.end} • {h.location} • {h.booked}/{h.capacity} booked</div>
                    </div>
                    {h.mine ? (
                      <button className={t.ghost} disabled={busy} onClick={() => run(() => api.delete(`/academics/office-hours/${h._id}/book`), "Booking cancelled")}>Cancel</button>
                    ) : (
                      <button className={t.btn} disabled={busy || h.booked >= h.capacity} onClick={() => run(() => api.post(`/academics/office-hours/${h._id}/book`, { topic }), "Slot booked")}>
                        {h.booked >= h.capacity ? "Full" : "Book"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )
        }
      </Panel>
    </Section>
  );
}

function Schedule({ t, setFlash }) {
  const res = useApi("/academics/schedule");
  return (
    <div className="space-y-8">
      <Panel res={res}>
        {({ slots }) => {
          const today = slots.filter((s) => s.day === todayName());
          return (
            <>
              <Section t={t} title={`Today (${todayName()})`}>
                {today.length ? <div className="space-y-2">{today.map((s, i) => <SlotRow key={i} t={t} s={s} />)}</div> : <Empty t={t}>No classes today.</Empty>}
              </Section>
              <Section t={t} title="Weekly timetable">
                {!slots.length ? (
                  <Empty t={t}>Your lecturers have not set class times yet.</Empty>
                ) : (
                  DAYS.filter((d) => slots.some((s) => s.day === d)).map((d) => (
                    <div key={d} className="mb-4">
                      <div className={`${t.sub} font-semibold mb-1`}>{d}</div>
                      <div className="space-y-2">{slots.filter((s) => s.day === d).map((s, i) => <SlotRow key={i} t={t} s={s} />)}</div>
                    </div>
                  ))
                )}
              </Section>
            </>
          );
        }}
      </Panel>
      <OfficeHoursForStudent t={t} setFlash={setFlash} />
    </div>
  );
}

function Fees({ t }) {
  const res = useApi("/academics/fees");
  return (
    <Panel res={res}>
      {(d) =>
        !d.fees.length ? (
          <Empty t={t}>No charges have been added to your account yet.</Empty>
        ) : (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 text-white">
              <div className="text-sm opacity-90">Outstanding balance</div>
              <div className="text-3xl font-bold">{money(d.balance)}</div>
              <div className="text-sm opacity-90 mt-1">
                {d.balance > 0 ? (d.nextDue ? `Next due ${fmtDate(d.nextDue)}` : "Pay at the bursary") : "You are fully paid up"}
              </div>
            </div>
            <Section t={t} title="Breakdown">
              <div className="space-y-2">
                {d.fees.map((f) => (
                  <div key={f._id} className={`${t.row} flex items-center justify-between`}>
                    <div>
                      <div className={t.title}>{f.item}</div>
                      <div className={t.sub}>Paid {money(f.paid)}{f.dueDate ? ` • due ${fmtDate(f.dueDate)}` : ""}</div>
                    </div>
                    <div className={`font-semibold ${f.balance ? "text-rose-500" : "text-green-500"}`}>{f.balance ? money(f.balance) : "Paid"}</div>
                  </div>
                ))}
              </div>
            </Section>
            <p className={t.sub}>Payments are confirmed by the bursary at the registrar&apos;s office; your balance updates once they record it.</p>
          </div>
        )
      }
    </Panel>
  );
}

function Grades({ t }) {
  const res = useApi("/academics/grades");
  const att = useApi("/academics/my-attendance");
  return (
    <div className="space-y-8">
      <Panel res={res}>
        {(d) => (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className={`${t.row} text-center`}>
                <div className="text-3xl font-bold text-emerald-500">{d.gpa ?? "-"}</div>
                <div className={t.sub}>GPA (4.0 scale)</div>
              </div>
              <div className={`${t.row} text-center`}>
                <div className="text-3xl font-bold text-blue-500">{d.courses.length}</div>
                <div className={t.sub}>Courses ({d.gradedCourses} graded)</div>
              </div>
            </div>
            <Section t={t} title="Courses">
              {!d.courses.length ? <Empty t={t}>Register for courses to see your progress here.</Empty> : (
                <div className="space-y-3">
                  {d.courses.map((c) => (
                    <div key={c.enrollmentId} className={t.row}>
                      <div className="flex justify-between">
                        <div className={t.title}>{c.code} - {c.name}</div>
                        <div className="font-bold text-emerald-500">{c.grade}</div>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-gray-300/50 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${c.progress || 0}%` }} />
                      </div>
                      <div className={t.sub}>{c.progress || 0}% complete</div>
                    </div>
                  ))}
                </div>
              )}
            </Section>
          </>
        )}
      </Panel>
      <Section t={t} title="Attendance">
        <Panel res={att}>
          {({ courses }) => !courses.length ? <Empty t={t}>No attendance recorded yet.</Empty> : (
            <div className="space-y-2">
              {courses.map((c) => (
                <div key={c.courseId} className={`${t.row} flex justify-between`}>
                  <div className={t.title}>{c.code}</div>
                  <div className={t.sub}>
                    {c.rate === null ? "No sessions yet" : `${c.rate}% • ${c.present} present, ${c.late} late, ${c.absent} absent`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </Section>
    </div>
  );
}

function StudentAssignmentCard({ t, a, setFlash, reload }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(a.submission?.text || "");
  const [link, setLink] = useState(a.submission?.link || "");
  const [busy, run] = useAction(setFlash, reload);
  const sub = a.submission;
  const overdue = new Date(a.dueDate) < new Date();
  const locked = sub?.gradedAt || (overdue && !sub);
  return (
    <div className={t.row}>
      <div className="flex justify-between gap-2">
        <div>
          <div className={t.title}>{a.title}</div>
          <div className={t.sub}>{a.courseCode} • due {fmtDateTime(a.dueDate)} • {a.points} pts</div>
        </div>
        <div className="text-right text-sm shrink-0">
          {sub?.gradedAt ? <span className="font-bold text-emerald-500">{sub.score}/{a.points}</span> : sub ? <span className="text-blue-500">Submitted</span> : overdue ? <span className="text-red-500">Overdue</span> : <span className="text-amber-500">Pending</span>}
        </div>
      </div>
      {a.description && <p className={`${t.sub} mt-2 whitespace-pre-wrap`}>{a.description}</p>}
      {sub?.feedback && <p className="mt-2 text-sm text-emerald-600">Feedback: {sub.feedback}</p>}
      {!locked && (
        <div className="mt-3">
          {!open ? (
            <button className={t.btn} onClick={() => setOpen(true)}>{sub ? "Edit submission" : "Submit"}</button>
          ) : (
            <div className="space-y-2">
              <textarea className={t.input} rows={4} placeholder="Your answer" value={text} onChange={(e) => setText(e.target.value)} maxLength={8000} />
              <input className={t.input} placeholder="Link to your work (optional, https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
              <div className="flex gap-2">
                <button className={t.btn} disabled={busy} onClick={async () => { if (await run(() => api.post(`/academics/assignments/${a._id}/submit`, { text, link }), "Submitted")) setOpen(false); }}>Send</button>
                <button className={t.ghost} onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StudentAssignments({ t, setFlash }) {
  const res = useApi("/academics/assignments");
  return (
    <Panel res={res}>
      {({ assignments }) => {
        const pending = assignments.filter((a) => !a.submission);
        const done = assignments.filter((a) => a.submission);
        const list = (items) => <div className="space-y-3">{items.map((a) => <StudentAssignmentCard key={a._id} t={t} a={a} setFlash={setFlash} reload={res.reload} />)}</div>;
        return (
          <div className="space-y-6">
            <Section t={t} title={`To do (${pending.length})`}>{pending.length ? list(pending) : <Empty t={t}>Nothing due. Well done!</Empty>}</Section>
            <Section t={t} title={`Submitted (${done.length})`}>{done.length ? list(done) : <Empty t={t}>No submissions yet.</Empty>}</Section>
          </div>
        );
      }}
    </Panel>
  );
}

function Thread({ t, p, setFlash, reload, me }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, run] = useAction(setFlash, reload);
  return (
    <div className={t.row}>
      <button className="w-full text-left" onClick={() => setOpen((o) => !o)}>
        <div className={t.title}>{p.title}</div>
        <div className={t.sub}>{p.courseCode} • {p.authorName}{p.authorRole === "teacher" ? " (lecturer)" : ""} • {p.replies.length} replies • {fmtDateTime(p.lastActivity)}</div>
      </button>
      {open && (
        <div className="mt-3 space-y-2">
          <p className={`text-sm whitespace-pre-wrap ${t.sub}`}>{p.body}</p>
          {p.replies.map((r, i) => (
            <div key={i} className="pl-3 border-l-2 border-blue-400">
              <div className={t.sub}><b>{r.authorName}</b>{r.authorRole === "teacher" ? " (lecturer)" : ""} • {fmtDateTime(r.createdAt)}</div>
              <div className={`text-sm whitespace-pre-wrap ${t.title}`}>{r.body}</div>
            </div>
          ))}
          <div className="flex gap-2">
            <input className={t.input} placeholder="Write a reply…" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
            <button className={t.btn} disabled={busy || !body.trim()} onClick={async () => { if (await run(() => api.post(`/academics/posts/${p._id}/replies`, { body }))) setBody(""); }}>Reply</button>
          </div>
          {p.authorId === me && <button className="text-xs text-red-500 underline" onClick={() => run(() => api.delete(`/academics/posts/${p._id}`), "Discussion deleted")}>Delete discussion</button>}
        </div>
      )}
    </div>
  );
}

function Announcements({ t }) {
  const res = useApi("/academics/announcements");
  return (
    <Panel res={res}>
      {({ announcements }) => !announcements.length ? <Empty t={t}>No announcements.</Empty> : (
        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a._id} className={t.row} onClick={() => !a.read && api.post(`/academics/announcements/${a._id}/read`).then(res.reload).catch(() => {})}>
              <div className="flex justify-between">
                <div className={t.title}>{!a.read && <span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-2" />}{a.title}</div>
                <div className={t.sub}>{a.courseCode}</div>
              </div>
              <div className={`text-sm whitespace-pre-wrap ${t.sub}`}>{a.body}</div>
              <div className={`${t.sub} text-xs mt-1`}>{a.from} • {fmtDateTime(a.createdAt)}</div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

function Community({ t, courses, setFlash, me }) {
  const res = useApi("/academics/posts");
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, run] = useAction(setFlash, res.reload);
  return (
    <div className="space-y-8">
      <Section t={t} title="Start a discussion">
        <div className="space-y-2">
          <CourseSelect t={t} courses={courses} value={courseId} onChange={setCourseId} />
          <input className={t.input} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} />
          <textarea className={t.input} rows={3} placeholder="What would you like to ask or share?" value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
          <button className={t.btn} disabled={busy || !courseId || !title.trim() || !body.trim()} onClick={async () => { if (await run(() => api.post("/academics/posts", { courseId, title, body }), "Posted")) { setTitle(""); setBody(""); } }}>Post</button>
        </div>
      </Section>
      <Section t={t} title="Course discussions">
        <Panel res={res}>
          {({ posts }) => !posts.length ? <Empty t={t}>No discussions yet. Be the first to start one.</Empty> : (
            <div className="space-y-2">{posts.map((p) => <Thread key={p._id} t={t} p={p} setFlash={setFlash} reload={res.reload} me={me} />)}</div>
          )}
        </Panel>
      </Section>
      <Section t={t} title="Announcements"><Announcements t={t} /></Section>
    </div>
  );
}

export function StudentQuickAction({ id, dark, courses = [], studentId }) {
  const t = useTheme(dark);
  const [flashView, setFlash] = useFlash();
  const list = courses.map((c) => ({ id: c.courseId || c._id || c.id, code: c.code, name: c.name || c.title }));
  return (
    <div>
      {flashView}
      {id === "course-materials" && <Materials t={t} />}
      {id === "class-schedule" && <Schedule t={t} setFlash={setFlash} />}
      {id === "tuition-fees" && <Fees t={t} />}
      {id === "grades-progress" && <Grades t={t} />}
      {id === "assignments" && <StudentAssignments t={t} setFlash={setFlash} />}
      {id === "student-community" && <Community t={t} courses={list} setFlash={setFlash} me={studentId} />}
    </div>
  );
}

/* ============================== TEACHER PANELS ============================== */
// Restyled with the shared kit (components/ui). Colours come from tokens, so
// dark mode needs no per-component handling. Every number is loaded from the
// API; after a write each panel calls `onChanged` so the overview stays in sync.
const WEEKDAYS = DAYS;
const GRADES = ["In Progress", "A", "A-", "B+", "B", "B-", "C+", "C", "D", "F"];
const ATT_STATUSES = ["present", "late", "absent", "excused"];
const ATT_ON = { present: "bg-ok text-white", late: "bg-warn text-white", absent: "bg-bad text-white", excused: "bg-info text-white" };

function useRun() {
  const toast = useToast();
  const [run, busy] = useRunner(toast);
  return [run, busy, toast];
}

function CourseSelectT({ courses, value, onChange, label = "Course", id }) {
  return (
    <Select id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select a course</option>
      {courses.map((c) => (
        <option key={c._id} value={c._id}>
          {c.code} - {c.title || c.name}
        </option>
      ))}
    </Select>
  );
}

function NoCourses() {
  return (
    <EmptyState
      icon={BookOpen}
      title="No courses assigned yet"
      body="The registrar assigns courses to lecturers. Once you have one, it will appear here."
    />
  );
}

/* --------------------------------- courses -------------------------------- */
function ScheduleEditor({ course, onSaved }) {
  const [slots, setSlots] = useState(course.schedule || []);
  const [run, busy] = useRun();
  const set = (i, k, v) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const invalid = slots.some((s) => !s.start || !s.end || s.end <= s.start);
  return (
    <div className="space-y-3">
      {!slots.length && <p className="text-sm text-muted">No class times yet. Add one so it shows in your timetable and your students&apos;.</p>}
      {slots.map((s, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1.2fr_1fr_1fr_1fr_auto]">
          <Select aria-label="Day" value={s.day} onChange={(e) => set(i, "day", e.target.value)}>
            {WEEKDAYS.map((d) => <option key={d}>{d}</option>)}
          </Select>
          <Input type="time" aria-label="Start time" value={s.start} onChange={(e) => set(i, "start", e.target.value)} />
          <Input type="time" aria-label="End time" value={s.end} onChange={(e) => set(i, "end", e.target.value)} />
          <Input aria-label="Room" placeholder="Room" value={s.room || ""} onChange={(e) => set(i, "room", e.target.value)} maxLength={60} />
          <Button variant="ghost" icon={Trash2} aria-label="Remove class time" onClick={() => setSlots((x) => x.filter((_, j) => j !== i))} />
        </div>
      ))}
      {invalid && <p className="text-xs text-bad">Each class time needs an end time after its start time.</p>}
      <div className="flex flex-wrap gap-2">
        <Button icon={Plus} onClick={() => setSlots((s) => [...s, { day: "Monday", start: "09:00", end: "10:00", room: "", type: "Lecture" }])}>Add class time</Button>
        <Button
          variant="primary"
          loading={busy}
          disabled={invalid}
          onClick={async () => {
            if (await run(() => api.put(`/academics/courses/${course._id}/schedule`, { schedule: slots }), "Schedule saved")) onSaved();
          }}
        >
          Save changes
        </Button>
      </div>
    </div>
  );
}

function MaterialsManager({ course }) {
  const res = useRes("/academics/materials", { params: { courseId: course._id } });
  const [run, busy] = useRun();
  const [f, setF] = useState({ title: "", url: "", type: "Link" });
  const [del, setDel] = useState(null);
  return (
    <div className="space-y-4">
      <Async
        res={res}
        skeletonRows={2}
        isEmpty={(d) => !d.materials.length}
        empty={<p className="text-sm text-muted">No materials for this course yet.</p>}
      >
        {({ materials }) => (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {materials.map((m) => (
              <li key={m._id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <a href={m.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 text-brand-strong hover:underline">
                  <ExternalLink size={14} className="shrink-0" />
                  <span className="truncate">{m.title}</span>
                  <Chip>{m.type}</Chip>
                </a>
                <Button variant="ghost" size="sm" icon={Trash2} aria-label={`Remove ${m.title}`} onClick={() => setDel(m)} />
              </li>
            ))}
          </ul>
        )}
      </Async>
      <form
        className="grid gap-2 sm:grid-cols-[1.2fr_1.5fr_auto_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(() => api.post("/academics/materials", { courseId: course._id, ...f }), "Material added")) {
            setF({ title: "", url: "", type: f.type });
            res.reload();
          }
        }}
      >
        <Input aria-label="Material title" placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={160} required />
        <Input aria-label="Material link" type="url" placeholder="https://" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} required />
        <Select aria-label="Material type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          {["Link", "PDF", "Video", "Slides", "Document"].map((x) => <option key={x}>{x}</option>)}
        </Select>
        <Button type="submit" variant="primary" loading={busy} icon={Plus}>Add material</Button>
      </form>
      <ConfirmDialog
        open={!!del}
        title="Remove this material?"
        body={del ? `Students will no longer see "${del.title}".` : ""}
        confirmLabel="Remove material"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (await run(() => api.delete(`/academics/materials/${del._id}`), "Material removed")) res.reload();
          setDel(null);
        }}
      />
    </div>
  );
}

export function MyCourses({ courses, reloadCourses, onChanged, onStartLive, startingId, liveBusy, dark }) {
  const [openId, setOpenId] = useState(null);
  const [tab, setTab] = useState("schedule");
  const course = courses.find((c) => c._id === openId);
  if (!courses.length) return <Card><NoCourses /></Card>;
  return (
    <>
      <Card flush>
        <ul className="divide-y divide-line">
          {courses.map((c) => {
            const enrolled = c.enrolledCount ?? c.enrolled ?? 0;
            const pct = c.capacity ? Math.min(100, Math.round((enrolled / c.capacity) * 100)) : 0;
            return (
              <li key={c._id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{c.code} - {c.title || c.name}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {[c.department, c.level && `Level ${c.level}`, c.semester, c.units != null && `${c.units} units`].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-sunken" role="img" aria-label={`${enrolled} of ${c.capacity} seats taken`}>
                      <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-muted">{enrolled} of {c.capacity} students</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {onStartLive && (
                    <Button variant="primary" icon={Video} loading={startingId === c._id} disabled={liveBusy} onClick={() => onStartLive(c)}>
                      Start live class
                    </Button>
                  )}
                  <Button icon={Settings2} onClick={() => { setTab("schedule"); setOpenId(c._id); }}>Manage</Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Drawer open={!!course} onClose={() => setOpenId(null)} title={course ? `${course.code} - ${course.title || course.name}` : ""} description="Class times and course materials" width="max-w-2xl" dark={dark}>
        {course && (
          <div className="space-y-5">
            <Tabs tabs={[{ id: "schedule", label: "Class times" }, { id: "materials", label: "Materials" }]} value={tab} onChange={setTab} />
            {tab === "schedule" ? (
              <ScheduleEditor key={course._id} course={course} onSaved={() => { reloadCourses && reloadCourses(); onChanged && onChanged(); }} />
            ) : (
              <MaterialsManager course={course} />
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}

/* ------------------------------- assignments ------------------------------ */
function NewAssignmentModal({ open, onClose, courses, onCreated, dark }) {
  const blank = { courseId: courses.length === 1 ? courses[0]._id : "", title: "", description: "", dueDate: "", points: 100 };
  const [f, setF] = useState(blank);
  const [run, busy] = useRun();
  const ok = f.courseId && f.title.trim() && f.dueDate && Number(f.points) > 0;
  const submit = async (e) => {
    e.preventDefault();
    if (!ok) return;
    if (await run(() => api.post("/academics/assignments", { ...f, dueDate: new Date(f.dueDate).toISOString() }), "Assignment created")) {
      setF(blank);
      onCreated();
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      dark={dark}
      title="New assignment"
      description="Students in the course see it straight away."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="new-assignment" loading={busy} disabled={!ok}>Create assignment</Button>
        </>
      }
    >
      <form id="new-assignment" onSubmit={submit} className="space-y-4">
        <Field label="Course" required>{(id) => <CourseSelectT id={id} courses={courses} value={f.courseId} onChange={(v) => setF({ ...f, courseId: v })} />}</Field>
        <Field label="Title" required>{(id) => <Input id={id} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={160} />}</Field>
        <Field label="Instructions">{(id) => <Textarea id={id} rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={4000} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date" required>{(id) => <Input id={id} type="datetime-local" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} />}</Field>
          <Field label="Points" required>{(id) => <Input id={id} type="number" min="1" max="1000" value={f.points} onChange={(e) => setF({ ...f, points: e.target.value })} />}</Field>
        </div>
      </form>
    </Modal>
  );
}

function SubmissionRow({ s, max, reload, onChanged }) {
  const [score, setScore] = useState(s.score ?? "");
  const [feedback, setFeedback] = useState(s.feedback || "");
  const [run, busy] = useRun();
  const bad = score !== "" && (Number(score) < 0 || Number(score) > max);
  return (
    <li className="space-y-3 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Avatar name={s.studentName} size={32} />
          <p className="font-medium text-ink">{s.studentName}</p>
        </div>
        {s.gradedAt ? <Chip tone="success">Graded {s.score}/{max}</Chip> : <Chip tone="warning">Not graded</Chip>}
      </div>
      {s.text && <p className="whitespace-pre-wrap rounded-lg bg-sunken p-3 text-sm text-ink">{s.text}</p>}
      {s.link && (
        <a href={s.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-strong hover:underline">
          <ExternalLink size={14} /> Open linked work
        </a>
      )}
      {!s.text && !s.link && <p className="text-sm text-muted">The student submitted without text or a link.</p>}
      <div className="grid gap-2 sm:grid-cols-[110px_1fr_auto]">
        <Input type="number" min="0" max={max} aria-label={`Score out of ${max}`} placeholder={`Score / ${max}`} value={score} onChange={(e) => setScore(e.target.value)} />
        <Input aria-label="Feedback" placeholder="Feedback for the student" value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={2000} />
        <Button
          variant="primary"
          loading={busy}
          disabled={score === "" || bad}
          onClick={async () => {
            if (await run(() => api.put(`/academics/submissions/${s._id}/grade`, { score: Number(score), feedback }), "Grade saved")) {
              reload();
              onChanged && onChanged();
            }
          }}
        >
          Save grade
        </Button>
      </div>
      {bad && <p className="text-xs text-bad">Score must be between 0 and {max}.</p>}
    </li>
  );
}

function SubmissionsView({ a, onBack, onChanged }) {
  const res = useRes(`/academics/assignments/${a._id}/submissions`);
  return (
    <div className="space-y-4">
      <Button variant="ghost" icon={ArrowLeft} onClick={onBack}>Back to assignments</Button>
      <Card title={a.title} description={`${a.courseCode} · due ${fmt.dateTime(a.dueDate)} · ${a.points} points`} flush>
        <Async
          res={res}
          isEmpty={(d) => !d.submissions.length}
          empty={<EmptyState icon={ClipboardCheck} title="No submissions yet" body="Submissions appear here as students hand them in." />}
        >
          {({ submissions }) => (
            <ul className="divide-y divide-line">
              {submissions.map((s) => <SubmissionRow key={s._id} s={s} max={a.points} reload={res.reload} onChanged={onChanged} />)}
            </ul>
          )}
        </Async>
      </Card>
    </div>
  );
}

export function TeacherAssignments({ courses, onChanged, focusId, onFocusDone, dark }) {
  const res = useRes("/academics/assignments");
  const [run] = useRun();
  const [view, setView] = useState(null);
  const [creating, setCreating] = useState(false);
  const [del, setDel] = useState(null);

  useEffect(() => {
    if (!focusId || !res.data) return;
    const hit = res.data.assignments.find((x) => x._id === focusId);
    if (hit) setView(hit);
    onFocusDone && onFocusDone();
  }, [focusId, res.data, onFocusDone]);

  if (view) return <SubmissionsView a={view} onBack={() => { setView(null); res.reload(); }} onChanged={onChanged} />;
  const rows = res.data?.assignments || [];
  return (
    <>
      <Card
        title="Assignments"
        description="Open an assignment to read and grade submissions."
        action={<Button variant="primary" icon={Plus} disabled={!courses.length} onClick={() => setCreating(true)}>New assignment</Button>}
        flush
      >
        <Async
          res={res}
          isEmpty={(d) => !d.assignments.length}
          empty={
            <EmptyState
              icon={ClipboardList}
              title="No assignments yet"
              body={courses.length ? "Create your first assignment and students will see it straight away." : "You need an assigned course before you can create assignments."}
              action={courses.length ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New assignment</Button> : null}
            />
          }
        >
          {() => (
            <DataTable
              rows={rows}
              onRowClick={setView}
              columns={[
                { key: "title", header: "Assignment", render: (a) => (<div><p className="font-medium">{a.title}</p><p className="text-xs text-muted">{a.courseCode}</p></div>) },
                { key: "dueDate", header: "Due", render: (a) => fmt.dateTime(a.dueDate) },
                { key: "points", header: "Points" },
                {
                  key: "progress",
                  header: "Submissions",
                  render: (a) => (
                    <div className="flex items-center gap-2">
                      <span>{a.graded} of {a.submitted} graded</span>
                      {a.submitted > a.graded && <Chip tone="warning">{a.submitted - a.graded} to grade</Chip>}
                    </div>
                  ),
                },
                {
                  key: "actions",
                  header: "",
                  align: "right",
                  render: (a) => (
                    <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" onClick={() => setView(a)}>Review</Button>
                      <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${a.title}`} onClick={() => setDel(a)} />
                    </div>
                  ),
                },
              ]}
            />
          )}
        </Async>
      </Card>
      <NewAssignmentModal open={creating} onClose={() => setCreating(false)} courses={courses} dark={dark} onCreated={() => { setCreating(false); res.reload(); onChanged && onChanged(); }} />
      <ConfirmDialog
        open={!!del}
        title="Delete this assignment?"
        body={del ? `"${del.title}" and all ${del.submitted} submission(s) will be removed. This cannot be undone.` : ""}
        confirmLabel="Delete assignment"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (await run(() => api.delete(`/academics/assignments/${del._id}`), "Assignment deleted")) {
            res.reload();
            onChanged && onChanged();
          }
          setDel(null);
        }}
      />
    </>
  );
}

/* ---------------------------------- grades -------------------------------- */
function RosterRow({ r, onChanged }) {
  const [grade, setGrade] = useState(r.grade);
  const [progress, setProgress] = useState(r.progress ?? 0);
  const [run, busy] = useRun();
  const dirty = grade !== r.grade || Number(progress) !== Number(r.progress ?? 0);
  const bad = progress === "" || Number(progress) < 0 || Number(progress) > 100;
  return (
    <li className="grid gap-2 px-5 py-3 md:grid-cols-[1fr_150px_120px_auto] md:items-center">
      <div className="min-w-0">
        <p className="truncate font-medium text-ink">{r.name}</p>
        <p className="text-xs text-muted">{r.studentId}</p>
      </div>
      <Select aria-label={`Final grade for ${r.name}`} value={grade} onChange={(e) => setGrade(e.target.value)}>
        {GRADES.map((g) => <option key={g}>{g}</option>)}
      </Select>
      <Input type="number" min="0" max="100" aria-label={`Course progress percent for ${r.name}`} value={progress} onChange={(e) => setProgress(e.target.value)} />
      <Button
        variant={dirty ? "primary" : "secondary"}
        loading={busy}
        disabled={!dirty || bad}
        onClick={async () => {
          if (await run(() => api.put(`/academics/enrollments/${r.enrollmentId}/grade`, { grade, progress: Number(progress) }), `Saved ${r.name}`)) onChanged && onChanged();
        }}
      >
        Save
      </Button>
    </li>
  );
}

function RosterTable({ courseId, onChanged }) {
  const res = useRes(`/academics/courses/${courseId}/roster`);
  return (
    <Async res={res} isEmpty={(d) => !d.roster.length} empty={<EmptyState icon={Users} title="No students enrolled" body="Students appear here once they are enrolled in this course." />}>
      {({ roster }) => (
        <>
          <div className="hidden grid-cols-[1fr_150px_120px_auto] gap-2 border-b border-line px-5 py-2 text-xs font-medium text-muted md:grid">
            <span>Student</span><span>Final grade</span><span>Progress %</span><span className="w-[72px]" />
          </div>
          <ul className="divide-y divide-line">{roster.map((r) => <RosterRow key={r.enrollmentId} r={r} onChanged={onChanged} />)}</ul>
        </>
      )}
    </Async>
  );
}

export function Grading({ courses, onChanged }) {
  const [courseId, setCourseId] = useState(courses.length === 1 ? courses[0]._id : "");
  if (!courses.length) return <Card><NoCourses /></Card>;
  return (
    <Card
      title="Final grades and progress"
      description="Set each student's grade and how far through the course they are."
      action={<div className="w-56 max-w-full"><CourseSelectT courses={courses} value={courseId} onChange={setCourseId} /></div>}
      flush
    >
      {courseId ? <RosterTable key={courseId} courseId={courseId} onChanged={onChanged} /> : <EmptyState icon={GraduationCap} title="Choose a course" body="Pick a course above to see its students." />}
    </Card>
  );
}

/* -------------------------------- attendance ------------------------------ */
function AttendanceSheet({ courseId, date, onChanged }) {
  const roster = useRes(`/academics/courses/${courseId}/roster`);
  const saved = useRes(`/academics/courses/${courseId}/attendance`, { params: { date } });
  const summary = useRes(`/academics/courses/${courseId}/attendance/summary`);
  const [marks, setMarks] = useState({});
  const [run, busy] = useRun();
  useEffect(() => {
    const m = {};
    (saved.data?.records || []).forEach((r) => { m[r.student] = r.status; });
    setMarks(m);
  }, [saved.data]);
  const rows = roster.data?.roster || [];
  const markAll = (status) => setMarks(Object.fromEntries(rows.map((r) => [r.studentId, status])));
  const counted = Object.keys(marks).length;
  return (
    <div className="space-y-6">
      <Card
        title="Register"
        description={saved.data?.taken ? "Attendance was already taken for this date. You are editing it." : "Not taken yet for this date."}
        action={rows.length ? <Button size="sm" onClick={() => markAll("present")}>Mark all present</Button> : null}
        flush
      >
        <Async res={roster} isEmpty={(d) => !d.roster.length} empty={<EmptyState icon={Users} title="No students enrolled" body="Students appear here once they are enrolled in this course." />}>
          {() => (
            <>
              <ul className="divide-y divide-line">
                {rows.map((r) => (
                  <li key={r.studentId} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <p className="min-w-0 truncate font-medium text-ink">{r.name}</p>
                    <div role="group" aria-label={`Attendance for ${r.name}`} className="flex overflow-hidden rounded-lg border border-line text-xs font-medium">
                      {ATT_STATUSES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={marks[r.studentId] === s}
                          onClick={() => setMarks((m) => ({ ...m, [r.studentId]: s }))}
                          className={`px-3 py-1.5 capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${marks[r.studentId] === s ? ATT_ON[s] : "bg-surface text-muted hover:bg-sunken"}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                <span className="text-sm text-muted">{counted} of {rows.length} marked</span>
                <Button
                  variant="primary"
                  loading={busy}
                  disabled={!counted}
                  onClick={async () => {
                    const body = { date, records: Object.entries(marks).map(([student, status]) => ({ student, status })) };
                    if (await run(() => api.post(`/academics/courses/${courseId}/attendance`, body), "Attendance saved")) {
                      saved.reload();
                      summary.reload();
                      onChanged && onChanged();
                    }
                  }}
                >
                  Save attendance
                </Button>
              </div>
            </>
          )}
        </Async>
      </Card>
      <Card title="Attendance rates" description="Students under 75% are flagged." flush>
        <Async res={summary} isEmpty={(d) => !d.sessions} empty={<EmptyState icon={CalendarCheck} title="No sessions recorded" body="Rates appear after you save attendance for the first time." />}>
          {({ sessions, students }) => (
            <>
              <p className="px-5 pt-4 text-sm text-muted">{sessions} session{sessions === 1 ? "" : "s"} recorded</p>
              <DataTable
                rowKey="studentId"
                rows={students}
                columns={[
                  { key: "name", header: "Student" },
                  { key: "absent", header: "Absences" },
                  { key: "rate", header: "Rate", render: (s) => (s.rate === null ? "–" : <Chip tone={s.rate < 75 ? "danger" : "success"}>{s.rate}%</Chip>) },
                ]}
              />
            </>
          )}
        </Async>
      </Card>
    </div>
  );
}

const isoLocalToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export function Attendance({ courses, onChanged }) {
  const [courseId, setCourseId] = useState(courses.length === 1 ? courses[0]._id : "");
  const [date, setDate] = useState(isoLocalToday());
  if (!courses.length) return <Card><NoCourses /></Card>;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
        <CourseSelectT courses={courses} value={courseId} onChange={setCourseId} />
        <Input type="date" aria-label="Date" value={date} max={isoLocalToday()} onChange={(e) => setDate(e.target.value)} />
      </div>
      {courseId && date ? (
        <AttendanceSheet key={`${courseId}${date}`} courseId={courseId} date={date} onChanged={onChanged} />
      ) : (
        <Card><EmptyState icon={CalendarCheck} title="Choose a course and date" body="Then mark who was present, late, absent or excused." /></Card>
      )}
    </div>
  );
}

/* ------------------------------- office hours ----------------------------- */
export function OfficeHours({ onChanged }) {
  const res = useRes("/academics/office-hours");
  const [run, busy] = useRun();
  const [f, setF] = useState({ day: "Monday", start: "14:00", end: "16:00", location: "Office", capacity: 6 });
  const [del, setDel] = useState(null);
  const done = () => { res.reload(); onChanged && onChanged(); };
  const bad = !f.start || !f.end || f.end <= f.start || !f.location.trim() || Number(f.capacity) < 1;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
      <Card title="Your office hours" description="Students book these slots from their portal." flush>
        <Async res={res} isEmpty={(d) => !d.hours.length} empty={<EmptyState icon={Clock} title="No office hours yet" body="Add a slot and students can book time with you." />}>
          {({ hours }) => (
            <ul className="divide-y divide-line">
              {hours.map((h) => (
                <li key={h._id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">{h.day}, {h.start} - {h.end}</p>
                      <p className="text-sm text-muted">{h.location} · {h.booked} of {h.capacity} booked</p>
                    </div>
                    <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${h.day} slot`} onClick={() => setDel(h)} />
                  </div>
                  {h.bookings.length > 0 && (
                    <ul className="mt-3 space-y-1.5 rounded-lg bg-sunken p-3">
                      {h.bookings.map((b) => (
                        <li key={b.student} className="flex items-center justify-between gap-2 text-sm">
                          <span className="min-w-0 truncate text-ink">{b.studentName || "Student"}{b.topic ? ` - ${b.topic}` : ""}</span>
                          <Button size="sm" variant="ghost" onClick={async () => { if (await run(() => api.delete(`/academics/office-hours/${h._id}/book`, { params: { student: b.student } }), "Booking removed")) done(); }}>Remove</Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Card>
      <Card title="Add a slot">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!bad && (await run(() => api.post("/academics/office-hours", { ...f, capacity: Number(f.capacity) }), "Slot added"))) done();
          }}
        >
          <Field label="Day">{(id) => <Select id={id} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}>{WEEKDAYS.slice(0, 6).map((d) => <option key={d}>{d}</option>)}</Select>}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts">{(id) => <Input id={id} type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />}</Field>
            <Field label="Ends" error={f.end && f.end <= f.start ? "Must be after the start time" : ""}>{(id) => <Input id={id} type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} />}</Field>
          </div>
          <Field label="Location">{(id) => <Input id={id} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} maxLength={80} />}</Field>
          <Field label="Students per slot">{(id) => <Input id={id} type="number" min="1" max="50" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />}</Field>
          <Button type="submit" variant="primary" loading={busy} disabled={bad} icon={Plus} className="w-full">Add slot</Button>
        </form>
      </Card>
      <ConfirmDialog
        open={!!del}
        title="Delete this slot?"
        body={del ? `${del.day} ${del.start} - ${del.end}${del.booked ? `. ${del.booked} booking(s) will be cancelled.` : "."}` : ""}
        confirmLabel="Delete slot"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (await run(() => api.delete(`/academics/office-hours/${del._id}`), "Slot deleted")) done();
          setDel(null);
        }}
      />
    </div>
  );
}

/* -------------------------------- messages -------------------------------- */
export function Communications({ courses, onChanged }) {
  const res = useRes("/academics/announcements");
  const [run, busy] = useRun();
  const blank = { courseId: courses.length === 1 ? courses[0]._id : "", title: "", body: "", priority: "medium" };
  const [f, setF] = useState(blank);
  const [del, setDel] = useState(null);
  const done = () => { res.reload(); onChanged && onChanged(); };
  const markRead = async (a) => {
    try {
      await api.post(`/academics/announcements/${a._id}/read`);
      done();
    } catch {
      /* the unread dot stays; nothing else to do */
    }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
      <Card title="Messages and announcements" flush>
        <Async res={res} isEmpty={(d) => !d.announcements.length} empty={<EmptyState icon={Inbox} title="No messages yet" body="Announcements you send and those sent to faculty show up here." />}>
          {({ announcements }) => (
            <ul className="divide-y divide-line">
              {announcements.map((a) => (
                <li key={a._id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      {!a.read && <span className="h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                      <p className="truncate font-medium text-ink">{a.title}</p>
                    </div>
                    {a.priority === "high" ? <StatusChip status="high" label="High priority" /> : null}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{a.body}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      {a.mine ? "You" : a.from}{a.courseCode ? ` to ${a.courseCode}` : " to faculty"} · {fmt.dateTime(a.createdAt)}
                    </p>
                    <div className="flex gap-1">
                      {!a.read && <Button size="sm" variant="ghost" onClick={() => markRead(a)}>Mark as read</Button>}
                      {a.mine && <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${a.title}`} onClick={() => setDel(a)} />}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Card>
      <Card title="Message a class" description="Sent to every student in the course.">
        {!courses.length ? (
          <p className="text-sm text-muted">You need an assigned course before you can message a class.</p>
        ) : (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run(() => api.post("/academics/announcements", f), "Message sent")) {
                setF({ ...f, title: "", body: "" });
                done();
              }
            }}
          >
            <Field label="Course" required>{(id) => <CourseSelectT id={id} courses={courses} value={f.courseId} onChange={(v) => setF({ ...f, courseId: v })} />}</Field>
            <Field label="Subject" required>{(id) => <Input id={id} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={160} />}</Field>
            <Field label="Message" required>{(id) => <Textarea id={id} rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={4000} />}</Field>
            <Field label="Priority">{(id) => <Select id={id} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{["low", "medium", "high"].map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</Select>}</Field>
            <Button type="submit" variant="primary" icon={Send} loading={busy} disabled={!f.courseId || !f.title.trim() || !f.body.trim()} className="w-full">Send message</Button>
          </form>
        )}
      </Card>
      <ConfirmDialog
        open={!!del}
        title="Delete this message?"
        body={del ? `"${del.title}" will disappear for everyone who received it.` : ""}
        confirmLabel="Delete message"
        onClose={() => setDel(null)}
        onConfirm={async () => {
          if (await run(() => api.delete(`/academics/announcements/${del._id}`), "Message deleted")) done();
          setDel(null);
        }}
      />
    </div>
  );
}

export function TeacherQuickAction({ id, dark, courses = [], reloadCourses, onChanged, onStartLive, startingId, liveBusy, focusAssignment, onFocusDone }) {
  return (
    <>
      {id === "my-courses" && <MyCourses courses={courses} reloadCourses={reloadCourses} onChanged={onChanged} onStartLive={onStartLive} startingId={startingId} liveBusy={liveBusy} dark={dark} />}
      {id === "student-assignments" && <TeacherAssignments courses={courses} onChanged={onChanged} focusId={focusAssignment} onFocusDone={onFocusDone} dark={dark} />}
      {id === "grade-management" && <Grading courses={courses} onChanged={onChanged} />}
      {id === "attendance" && <Attendance courses={courses} onChanged={onChanged} />}
      {id === "office-hours" && <OfficeHours onChanged={onChanged} />}
      {id === "faculty-communications" && <Communications courses={courses} onChanged={onChanged} />}
    </>
  );
}

/* ============================ OVERVIEW WIDGETS ============================== */
// Presentational: the portal passes in what /staff/me/dashboard returned.
const WidgetEmpty = ({ children }) => <p className="px-5 py-6 text-sm text-muted">{children}</p>;

function WidgetRow({ title, sub, aside, onClick }) {
  const body = (
    <>
      <div className="min-w-0 flex-1 text-left">
        <p className="truncate text-sm font-medium text-ink">{title}</p>
        {sub && <p className="truncate text-xs text-muted">{sub}</p>}
      </div>
      {aside}
    </>
  );
  const cls = "flex w-full items-center justify-between gap-3 px-5 py-3";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none`}>{body}</button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function TeacherToday({ items = [], day, onStartLive, startingId, liveBusy }) {
  if (!items.length) return <WidgetEmpty>Nothing scheduled{day ? ` on ${day}` : " today"}. Add class times under My courses.</WidgetEmpty>;
  return (
    <ul className="divide-y divide-line">
      {items.map((r, i) => (
        <li key={i}>
          <WidgetRow
            title={`${r.start} - ${r.end} · ${r.kind === "class" ? `${r.code} - ${r.title}` : "Office hours"}`}
            sub={[r.kind === "class" ? r.type : `${r.booked} of ${r.capacity} booked`, r.room].filter(Boolean).join(" · ")}
            aside={
              r.kind === "class" && onStartLive && r.courseId ? (
                <Button size="sm" variant="primary" icon={Video} loading={startingId === r.courseId} disabled={liveBusy} onClick={() => onStartLive(r.courseId)}>Start live class</Button>
              ) : (
                <Chip tone={r.kind === "class" ? "brand" : "info"}>{r.kind === "class" ? "Class" : "Office hours"}</Chip>
              )
            }
          />
        </li>
      ))}
    </ul>
  );
}

export function TeacherPendingGrading({ items = [], onOpen }) {
  if (!items.length) return <WidgetEmpty>Nothing is waiting to be graded.</WidgetEmpty>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a._id}>
          <WidgetRow
            title={a.title}
            sub={`${a.courseCode} · due ${fmt.date(a.dueDate)}`}
            onClick={onOpen ? () => onOpen(a) : undefined}
            aside={<Chip tone="warning">{Math.max(0, a.submitted - a.graded)} to grade</Chip>}
          />
        </li>
      ))}
    </ul>
  );
}

export function TeacherDeadlines({ items = [], onOpen }) {
  if (!items.length) return <WidgetEmpty>No assignment deadlines coming up.</WidgetEmpty>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a._id}>
          <WidgetRow title={a.title} sub={a.courseCode} onClick={onOpen ? () => onOpen(a) : undefined} aside={<span className="text-xs text-muted">{fmt.dateTime(a.dueDate)}</span>} />
        </li>
      ))}
    </ul>
  );
}

export function TeacherAlerts({ items = [] }) {
  if (!items.length) return <WidgetEmpty>No attendance concerns right now.</WidgetEmpty>;
  return (
    <ul className="divide-y divide-line">
      {items.map((s) => (
        <li key={`${s.courseId}${s.studentId}`}>
          <WidgetRow title={s.name} sub={`${s.absent} absence${s.absent === 1 ? "" : "s"} in ${s.courseCode}`} aside={<Chip tone={s.rate < 50 ? "danger" : "warning"}>{s.rate}%</Chip>} />
        </li>
      ))}
    </ul>
  );
}

export function TeacherAnnouncements({ items = [], onOpen }) {
  if (!items.length) return <WidgetEmpty>No announcements yet.</WidgetEmpty>;
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a._id}>
          <WidgetRow
            title={a.title}
            sub={`${a.mine ? "You" : a.authorName} · ${fmt.ago(a.createdAt)}`}
            onClick={onOpen}
            aside={!a.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-brand" aria-label="Unread" /> : null}
          />
        </li>
      ))}
    </ul>
  );
}

/* ============================ DASHBOARD SIDEBARS ============================ */
// Small live widgets for the overview tab (replace the old sample-data cards).
const Mini = ({ dark, children }) => <p className={`text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>{children}</p>;

export function StudentDeadlines({ dark }) {
  const t = useTheme(dark);
  const res = useApi("/academics/assignments");
  if (res.loading && !res.data) return <Mini dark={dark}>Loading…</Mini>;
  if (res.error) return <Mini dark={dark}>{res.error}</Mini>;
  const items = res.data.assignments.filter((a) => !a.submission && new Date(a.dueDate) > new Date()).slice(0, 4);
  if (!items.length) return <Mini dark={dark}>No upcoming deadlines.</Mini>;
  return (
    <div className="space-y-3">
      {items.map((a) => (
        <div key={a._id} className={`p-3 border-l-4 border-blue-500 rounded-r-lg ${dark ? "bg-gray-700/50" : "bg-blue-50/50"}`}>
          <div className={t.title}>{a.title}</div>
          <div className={t.sub}>{a.courseCode} • due {fmtDateTime(a.dueDate)}</div>
        </div>
      ))}
    </div>
  );
}

export function StudentRecent({ dark }) {
  const res = useApi("/academics/announcements");
  if (res.loading && !res.data) return <Mini dark={dark}>Loading…</Mini>;
  if (res.error) return <Mini dark={dark}>{res.error}</Mini>;
  const items = res.data.announcements.slice(0, 4);
  if (!items.length) return <Mini dark={dark}>Announcements from your lecturers will show up here.</Mini>;
  return (
    <div className="space-y-3">
      {items.map((a) => (
        <div key={a._id} className="p-2">
          <p className={`font-medium ${dark ? "text-white" : "text-gray-900"}`}>{a.title}</p>
          <p className={`text-sm ${dark ? "text-gray-400" : "text-gray-600"}`}>{a.courseCode} • {a.from}</p>
          <p className="text-xs text-gray-400">{fmtDateTime(a.createdAt)}</p>
        </div>
      ))}
    </div>
  );
}
