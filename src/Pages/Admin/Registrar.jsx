import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { BookOpen, ClipboardList, LayoutDashboard, RefreshCw, Users } from "lucide-react";
import api, { clearSession, errorMessage } from "../../utils/api";
import useResource, { useAction } from "../../hooks/useResource";
import ChangePasswordButton from "../../components/ChangePasswordButton";
import SiteContentLink from "../../components/SiteContentLink";
import { AppShell, Button, ToastProvider, useToast } from "../../components/ui";
import Overview from "./registrar/Overview";
import Students from "./registrar/Students";
import Courses from "./registrar/Courses";
import Registrations from "./registrar/Registrations";
import { CredentialsModal } from "./registrar/shared";

const THEME_KEY = "registrarTheme";
const EMPTY = [];

const readOfficer = () => {
  try {
    const d = JSON.parse(Cookies.get("data") || "null");
    return d ? { name: d.fullName || d.name || d.id || "Signed in", sub: d.role } : null;
  } catch {
    return null;
  }
};
const readDark = () => {
  try {
    return localStorage.getItem(THEME_KEY) === "dark";
  } catch {
    return false;
  }
};

const TITLES = {
  overview: ["Registrar overview", "Requests, seats and new students at a glance"],
  students: ["Students", "Records, fees and course registrations"],
  courses: ["Courses", "Lecturers, capacity and schedule"],
  registrations: ["Registrations", "Approve requests and register students"],
};

function Console() {
  const navigate = useNavigate();
  const toast = useToast();
  const [section, setSection] = useState("overview");
  const [drawer, setDrawer] = useState(null); // student drawer: "new" | student id
  const [creds, setCreds] = useState(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [dark, setDark] = useState(readDark);
  const [refreshing, setRefreshing] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const officer = useMemo(readOfficer, []);

  const res = useResource("/registrar", { select: (d) => d.data, refreshMs: 60000 });
  const lecturers = useResource("/registrar/lecturers", { select: (d) => d.lecturers || [] });
  const [run, acting] = useAction(toast);
  const inflight = useRef(false);
  const busy = acting || deciding;

  const students = res.data?.students || EMPTY;
  const courses = res.data?.courses || EMPTY;
  const enrollments = res.data?.enrollments || EMPTY;
  const pending = useMemo(() => enrollments.filter((e) => e.status === "pending").length, [enrollments]);
  const departments = useMemo(
    () => [...new Set([...students.map((s) => s.department), ...courses.map((c) => c.department)].filter(Boolean))].sort(),
    [students, courses],
  );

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
        localStorage.setItem(THEME_KEY, v ? "light" : "dark");
      } catch {
        /* storage unavailable: the choice lasts for this visit only */
      }
      return !v;
    });

  // One write at a time: runs the request, toasts the outcome, then reloads the data
  const write = useCallback(
    async (fn, message) => {
      if (inflight.current) return false;
      inflight.current = true;
      try {
        const out = await run(fn, message);
        if (out) await res.refresh();
        return out;
      } finally {
        inflight.current = false;
      }
    },
    [run, res],
  );

  // Approve or reject one or many registrations; reports what the server refused
  const decide = useCallback(
    async (rows, status) => {
      if (inflight.current) return;
      inflight.current = true;
      setDeciding(true);
      let ok = 0;
      const failed = [];
      for (const r of rows) {
        try {
          await api.put(`/registrar/registration/${r._id}/status`, { status });
          ok += 1;
        } catch (e) {
          failed.push(`${r.student}, ${r.code}: ${errorMessage(e, "could not be updated")}`);
        }
      }
      const word = status === "approved" ? "approved" : "rejected";
      if (ok) toast(ok === 1 ? `Registration ${word}` : `${ok} registrations ${word}`, "success");
      failed.slice(0, 3).forEach((m) => toast(m, "error"));
      if (failed.length > 3) toast(`${failed.length - 3} more could not be updated.`, "error");
      await res.refresh();
      setDeciding(false);
      inflight.current = false;
    },
    [toast, res],
  );

  const refreshNow = async () => {
    setRefreshing(true);
    await Promise.all([res.refresh(), lecturers.refresh()]);
    setRefreshing(false);
  };
  const logout = () => {
    clearSession();
    navigate("/academy/admin/login");
  };
  const openStudent = (id) => {
    setDrawer(id);
    setSection("students");
  };
  const go = (id) => {
    setDrawer(null);
    setSection(id);
  };

  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "courses", label: "Courses", icon: BookOpen },
    { id: "registrations", label: "Registrations", icon: ClipboardList, badge: pending || undefined },
  ];
  const [title, subtitle] = TITLES[section];

  return (
    <>
      <AppShell
        brand={{ name: "Nic Maurice Nursing Academy", sub: "Registrar" }}
        nav={nav}
        active={section}
        onNav={go}
        user={officer}
        onLogout={logout}
        onChangePassword={() => setPwOpen(true)}
        dark={dark}
        onToggleTheme={toggleTheme}
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <SiteContentLink className="px-2 text-sm font-medium text-brand-strong hover:underline" />
            <Button size="sm" icon={RefreshCw} loading={refreshing} onClick={refreshNow}>Refresh</Button>
          </>
        }
      >
        {res.error && res.data !== null && (
          <p role="alert" className="rounded-lg border border-bad/40 bg-bad-soft px-4 py-2 text-sm text-bad">
            The latest refresh failed: {res.error}. You are seeing the last data that loaded.
          </p>
        )}
        {section === "overview" && (
          <Overview res={res} students={students} courses={courses} enrollments={enrollments} busy={busy} onDecide={decide} onGo={go} onOpenStudent={openStudent} />
        )}
        {section === "students" && (
          <Students
            res={res}
            students={students}
            enrollments={enrollments}
            departments={departments}
            drawer={drawer}
            setDrawer={setDrawer}
            busy={busy}
            write={write}
            onCreds={setCreds}
            dark={dark}
          />
        )}
        {section === "courses" && (
          <Courses res={res} courses={courses} departments={departments} lecturers={lecturers} busy={busy} write={write} dark={dark} />
        )}
        {section === "registrations" && (
          <Registrations res={res} enrollments={enrollments} students={students} courses={courses} busy={busy} write={write} onDecide={decide} dark={dark} />
        )}
      </AppShell>
      <CredentialsModal creds={creds} onClose={() => setCreds(null)} dark={dark} />
      <ChangePasswordButton endpoint="/admin/change-password" open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}

export default function RegistrarDashboard() {
  return (
    <ToastProvider>
      <Console />
    </ToastProvider>
  );
}
