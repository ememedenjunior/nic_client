import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import {
  Bell, BookOpen, CalendarCheck, ClipboardList, Clock, GraduationCap, LayoutDashboard, MessageSquare,
  Mic, MicOff, Monitor, MonitorOff, Paperclip, PhoneOff, Send, Users, Video, VideoOff, Circle, Square, Wifi, WifiOff,
} from "lucide-react";
import api, { errorMessage } from "../../utils/api";
import useResource from "../../hooks/useResource";
import useTeacherLive from "../../hooks/useTeacherLive";
import {
  AppShell, Button, Card, Chip, ConfirmDialog, ErrorState, Field, Input, Modal, StatStrip, ToastProvider, cx, fmt, useToast,
} from "../ui";
import {
  TeacherAlerts, TeacherAnnouncements, TeacherDeadlines, TeacherPendingGrading, TeacherQuickAction, TeacherToday,
} from "../QuickActionPanels";

const SETTINGS_KEY = "teacherDashboardSettings";
const readDark = () => {
  try {
    return !!JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}").darkMode;
  } catch {
    return false;
  }
};

// section id -> QuickActionPanels id and page title
const SECTIONS = {
  overview: { title: "Overview" },
  courses: { title: "My courses", panel: "my-courses" },
  assignments: { title: "Assignments", panel: "student-assignments" },
  grades: { title: "Grades", panel: "grade-management" },
  attendance: { title: "Attendance", panel: "attendance" },
  "office-hours": { title: "Office hours", panel: "office-hours" },
  messages: { title: "Messages", panel: "faculty-communications" },
};

const localWeekday = () => new Date().toLocaleDateString("en-US", { weekday: "long" });

const cookieTeacher = () => {
  try {
    return JSON.parse(Cookies.get("teacherData") || "null") || null;
  } catch {
    return null;
  }
};

/* ------------------------------ change password ---------------------------- */
function ChangePasswordModal({ open, onClose, dark }) {
  const toast = useToast();
  const blank = { currentPassword: "", newPassword: "", confirm: "" };
  const [f, setF] = useState(blank);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setF(blank);
    setError("");
    onClose();
  };
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (f.newPassword.length < 8) return setError("The new password needs at least 8 characters.");
    if (f.newPassword !== f.confirm) return setError("The new passwords do not match. Retype them.");
    setBusy(true);
    try {
      const { data } = await api.post("/staff/change-password", { currentPassword: f.currentPassword, newPassword: f.newPassword });
      if (data.token) Cookies.set("token", data.token, { expires: 1, sameSite: "strict", secure: window.location.protocol === "https:" });
      toast("Password updated", "success");
      close();
    } catch (err) {
      setError(errorMessage(err, "Could not change the password. Check your current password and try again."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={close}
      dark={dark}
      size="sm"
      title="Change password"
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" type="submit" form="teacher-pw" loading={busy}>Update password</Button>
        </>
      }
    >
      <form id="teacher-pw" onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="rounded-lg bg-bad-soft p-3 text-sm text-bad">{error}</p>}
        <Field label="Current password" required>{(id) => <Input id={id} type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />}</Field>
        <Field label="New password" hint="At least 8 characters" required>{(id) => <Input id={id} type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />}</Field>
        <Field label="Confirm new password" required>{(id) => <Input id={id} type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />}</Field>
      </form>
    </Modal>
  );
}

/* -------------------------------- live class ------------------------------- */
function CtrlButton({ on = true, danger, label, icon: Icon, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={danger ? undefined : on}
      title={label}
      className={cx(
        "flex h-11 w-11 items-center justify-center rounded-full border transition-colors disabled:opacity-50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        danger ? "border-transparent bg-bad text-white hover:opacity-90" : on ? "border-line bg-surface text-ink hover:bg-sunken" : "border-transparent bg-bad-soft text-bad",
      )}
    >
      <Icon size={18} />
    </button>
  );
}

function LiveClassView({ live }) {
  const [text, setText] = useState("");
  const [ending, setEnding] = useState(false);
  const fileRef = useRef(null);
  const course = live.selectedCourseForLive;
  const reconnecting = live.connectionStatus === "reconnecting";

  useEffect(() => {
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const send = (e) => {
    e.preventDefault();
    if (live.sendChatMessage(text)) setText("");
  };

  return (
    <div className="portal fixed inset-0 z-[80] flex flex-col bg-canvas text-ink" data-theme="dark">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{course ? `${course.code} - ${course.title || course.name}` : "Live class"}</p>
          <p className="text-xs text-muted">Live class in progress</p>
        </div>
        <div className="flex items-center gap-2">
          <Chip tone={reconnecting ? "warning" : live.connectionStatus === "active" ? "success" : "neutral"}>
            {reconnecting ? <WifiOff size={12} /> : <Wifi size={12} />}
            {reconnecting ? "Reconnecting" : live.connectionStatus === "active" ? "Connected" : live.connectionStatus}
          </Chip>
          <Chip tone="brand"><Users size={12} /> {live.participantCount} {live.participantCount === 1 ? "student" : "students"}</Chip>
          {live.isRecording && <Chip tone="danger"><Circle size={10} className="fill-current" /> Recording</Chip>}
        </div>
      </header>

      {reconnecting && (
        <div role="alert" className="border-b border-warn/40 bg-warn-soft px-4 py-2 text-sm text-warn sm:px-6">
          Connection lost. Reconnecting now. Keep this tab open and your class will resume automatically.
        </div>
      )}

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex min-h-0 flex-col">
          <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black">
            <video ref={live.localVideoRef} autoPlay playsInline muted className="max-h-full max-w-full" />
            {!live.isVideoEnabled && !live.isScreenSharing && (
              <p className="absolute inset-0 flex items-center justify-center text-sm text-white/70">Your camera is off. Students see no video.</p>
            )}
            {live.isScreenSharing && <span className="absolute left-3 top-3 rounded bg-black/70 px-2 py-1 text-xs text-white">You are sharing your screen</span>}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line px-4 py-3">
            <CtrlButton on={live.isAudioEnabled} label={live.isAudioEnabled ? "Mute microphone" : "Unmute microphone"} icon={live.isAudioEnabled ? Mic : MicOff} onClick={live.toggleAudio} />
            <CtrlButton on={live.isVideoEnabled} label={live.isVideoEnabled ? "Turn camera off" : "Turn camera on"} icon={live.isVideoEnabled ? Video : VideoOff} onClick={live.toggleVideo} />
            <CtrlButton on={!live.isScreenSharing} label={live.isScreenSharing ? "Stop sharing screen" : "Share screen"} icon={live.isScreenSharing ? MonitorOff : Monitor} onClick={live.shareScreen} />
            <CtrlButton on={!live.isRecording} label={live.isRecording ? "Stop recording" : "Record class"} icon={live.isRecording ? Square : Circle} onClick={live.isRecording ? live.stopRecording : live.startRecording} />
            <CtrlButton danger label="End class" icon={PhoneOff} onClick={() => setEnding(true)} />
          </div>
        </section>

        <aside className="flex min-h-0 flex-col border-t border-line bg-surface lg:border-l lg:border-t-0" aria-label="Class chat">
          <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Class chat</h2>
          <div ref={live.chatContainerRef} className="min-h-[140px] flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
            {!live.chatMessages.length && <p className="text-sm text-muted">No messages yet. Students can chat and you can share files up to 2 MB.</p>}
            {live.chatMessages.map((m) => (
              <div key={m.id} className={cx("flex flex-col", m.isTeacher ? "items-end" : "items-start")}>
                <p className="mb-0.5 text-xs text-muted">{m.isTeacher ? "You" : m.sender} · {m.timestamp ? new Date(m.timestamp).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : ""}</p>
                <div className={cx("max-w-[90%] break-words rounded-lg px-3 py-2 text-sm", m.isTeacher ? "bg-brand text-white" : "bg-sunken text-ink")}>
                  {m.type === "file" ? (
                    <a href={m.fileUrl} download={m.fileName} className="inline-flex items-center gap-1.5 underline">
                      <Paperclip size={14} /> {m.fileName}
                    </a>
                  ) : (
                    m.message
                  )}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-3">
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files && e.target.files[0];
                if (file) live.shareFile(file);
                e.target.value = "";
              }}
            />
            <Button type="button" variant="ghost" icon={Paperclip} aria-label="Share a file" onClick={() => fileRef.current && fileRef.current.click()} />
            <Input aria-label="Chat message" placeholder="Message the class" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
            <Button type="submit" variant="primary" icon={Send} aria-label="Send message" disabled={!text.trim()} />
          </form>
        </aside>
      </div>

      <ConfirmDialog
        open={ending}
        title="End this class for everyone?"
        body="Students will be disconnected. A recording in progress is saved to your downloads."
        confirmLabel="End class"
        onClose={() => setEnding(false)}
        onConfirm={async () => {
          if (live.isRecording) live.stopRecording();
          await live.stopLiveClass();
          setEnding(false);
        }}
      />
    </div>
  );
}

/* --------------------------------- overview -------------------------------- */
function Overview({ overview, courses, day, go, onStartLive, startingId, liveBusy, onOpenAssignment }) {
  const d = overview.data;
  const s = d?.stats;
  if (overview.error && !d) return <Card><ErrorState message={overview.error} onRetry={overview.reload} /></Card>;
  const loading = !d;
  return (
    <>
      <StatStrip
        loading={loading}
        items={[
          { label: "Students", value: s && fmt.number(s.totalStudents), hint: s ? (s.pendingEnrollmentRequests > 0 ? `${s.pendingEnrollmentRequests} enrolment request${s.pendingEnrollmentRequests === 1 ? "" : "s"} pending` : s.newEnrollments30d > 0 ? `${s.newEnrollments30d} new in the last 30 days` : "") : "" },
          { label: "Active courses", value: s && fmt.number(s.activeCourses) },
          { label: "Submissions to grade", value: s && fmt.number(s.pendingSubmissions), tone: "warn", hint: s && s.assignmentsToGrade ? `across ${s.assignmentsToGrade} assignment${s.assignmentsToGrade === 1 ? "" : "s"}` : "" },
          { label: "Unread messages", value: s && fmt.number(s.unreadAnnouncements), tone: "warn" },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={`Today, ${d?.day || day}`} description="Classes and office hours" flush>
            {loading ? <div className="p-5 text-sm text-muted">Loading</div> : (
              <TeacherToday items={d.today} day={d.day} onStartLive={courses.length ? onStartLive : undefined} startingId={startingId} liveBusy={liveBusy} />
            )}
          </Card>
          <Card title="Needs grading" action={<Button size="sm" variant="ghost" onClick={() => go("assignments")}>All assignments</Button>} flush>
            {loading ? <div className="p-5 text-sm text-muted">Loading</div> : <TeacherPendingGrading items={d.pendingGrading} onOpen={onOpenAssignment} />}
          </Card>
          <Card title="Upcoming deadlines" flush>
            {loading ? <div className="p-5 text-sm text-muted">Loading</div> : <TeacherDeadlines items={d.upcomingDeadlines} onOpen={onOpenAssignment} />}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Attendance concerns" description="Students under 75%" action={<Button size="sm" variant="ghost" onClick={() => go("attendance")}>Attendance</Button>} flush>
            {loading ? <div className="p-5 text-sm text-muted">Loading</div> : <TeacherAlerts items={d.alerts} />}
          </Card>
          <Card title="Recent announcements" action={<Button size="sm" variant="ghost" onClick={() => go("messages")}>Messages</Button>} flush>
            {loading ? <div className="p-5 text-sm text-muted">Loading</div> : <TeacherAnnouncements items={d.announcements} onOpen={() => go("messages")} />}
          </Card>
        </div>
      </div>
    </>
  );
}

/* ---------------------------------- portal --------------------------------- */
function Portal() {
  const navigate = useNavigate();
  const toast = useToast();
  const [section, setSection] = useState("overview");
  const [dark, setDark] = useState(readDark);
  const [pwOpen, setPwOpen] = useState(false);
  const [focusAssignment, setFocusAssignment] = useState(null);
  const day = useMemo(localWeekday, []);

  const overview = useResource("/staff/me/dashboard", { params: { day }, refreshMs: 60000 });
  const coursesRes = useResource("/staff/me/courses", { refreshMs: 60000, select: (d) => d.courses || [] });
  const courses = coursesRes.data || [];

  const notify = useCallback((message, type) => toast(message, type || "info"), [toast]);
  const live = useTeacherLive({ notify });

  const refreshAll = useCallback(() => {
    overview.refresh();
    coursesRes.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview.refresh, coursesRes.refresh]);

  // Modals render outside the shell, so mirror the theme on <html> as well
  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    return () => root.removeAttribute("data-theme");
  }, [dark]);

  const toggleTheme = () =>
    setDark((v) => {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ darkMode: !v }));
      } catch {
        /* storage unavailable: the choice lasts for this visit only */
      }
      return !v;
    });

  const logout = async () => {
    if (live.isLiveActive) await live.stopLiveClass();
    ["token", "teacherData", "userRole"].forEach((k) => Cookies.remove(k));
    navigate("/academy/teacher/login");
  };

  const startLive = (courseOrId) => {
    const course = typeof courseOrId === "string" ? courses.find((c) => c._id === courseOrId) : courseOrId;
    if (course) live.startLiveClass(course);
  };
  const startingId = live.isStarting && live.selectedCourseForLive ? live.selectedCourseForLive._id : null;

  const go = (id) => setSection(id);
  const openAssignment = (a) => {
    setFocusAssignment(a._id);
    setSection("assignments");
  };

  const t = overview.data?.teacher;
  const cached = cookieTeacher();
  const name = t?.name || (!t && cached ? cached.name || [cached.firstName, cached.lastName].filter(Boolean).join(" ") : "") || "";
  const stats = overview.data?.stats;

  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "courses", label: "My courses", icon: BookOpen },
    { id: "assignments", label: "Assignments", icon: ClipboardList, badge: stats?.pendingSubmissions || 0 },
    { id: "grades", label: "Grades", icon: GraduationCap },
    { id: "attendance", label: "Attendance", icon: CalendarCheck },
    { id: "office-hours", label: "Office hours", icon: Clock, badge: stats?.officeHourBookings || 0 },
    { id: "messages", label: "Messages", icon: MessageSquare, badge: stats?.unreadAnnouncements || 0 },
  ];

  const unread = stats?.unreadAnnouncements || 0;
  const bell = (
    <button
      type="button"
      onClick={() => go("messages")}
      aria-label={unread ? `Messages, ${unread} unread` : "Messages"}
      className="relative rounded-lg p-2 text-muted hover:bg-sunken hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <Bell size={20} />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bad px-1 text-[11px] font-semibold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );

  const sub = [t?.position, t?.department].filter(Boolean).join(" · ");
  const cfg = SECTIONS[section];

  return (
    <>
      <AppShell
        brand={{ name: "Faculty portal", sub: t?.department || "" }}
        nav={nav}
        active={section}
        onNav={go}
        user={{ name, sub: t?.email || "" }}
        onLogout={logout}
        onChangePassword={() => setPwOpen(true)}
        title={cfg.title}
        subtitle={section === "overview" ? [name && `Welcome, ${name}`, sub].filter(Boolean).join(" · ") : undefined}
        actions={bell}
        dark={dark}
        onToggleTheme={toggleTheme}
      >
        {section === "overview" ? (
          <Overview
            overview={overview}
            courses={courses}
            day={day}
            go={go}
            onStartLive={startLive}
            startingId={startingId}
            liveBusy={live.isStarting}
            onOpenAssignment={openAssignment}
          />
        ) : coursesRes.error && coursesRes.data === null ? (
          <Card><ErrorState message={coursesRes.error} onRetry={coursesRes.reload} /></Card>
        ) : coursesRes.data === null ? (
          <Card><p className="p-5 text-sm text-muted">Loading your courses</p></Card>
        ) : (
          <TeacherQuickAction
            id={cfg.panel}
            dark={dark}
            courses={courses}
            reloadCourses={coursesRes.refresh}
            onChanged={refreshAll}
            onStartLive={startLive}
            startingId={startingId}
            liveBusy={live.isStarting}
            focusAssignment={focusAssignment}
            onFocusDone={() => setFocusAssignment(null)}
          />
        )}
      </AppShell>
      <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} dark={dark} />
      {live.isLiveActive && <LiveClassView live={live} />}
    </>
  );
}

export default function TeacherDashboard() {
  return (
    <ToastProvider>
      <Portal />
    </ToastProvider>
  );
}
