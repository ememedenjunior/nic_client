import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { LayoutDashboard, RefreshCw, UserPlus, Users } from "lucide-react";
import api, { clearSession } from "../../utils/api";
import useResource, { useAction } from "../../hooks/useResource";
import ChangePasswordButton from "../../components/ChangePasswordButton";
import SiteContentLink from "../../components/SiteContentLink";
import { AppShell, Button, Drawer, ToastProvider, useToast } from "../../components/ui";
import Overview from "./hr/Overview";
import Directory from "./hr/Directory";
import StaffForm from "./hr/StaffForm";
import StaffDrawer from "./hr/StaffDrawer";
import CredentialsModal from "./hr/CredentialsModal";
import { departmentsOf, fullName, staffId, statusLabel } from "./hr/shared";

const THEME_KEY = "hrTheme";
const EMPTY = [];
const TITLES = {
  overview: ["HR overview", "Headcount, status and recent hires"],
  directory: ["Staff directory", "Find, edit and change the status of employees"],
};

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

function Console() {
  const navigate = useNavigate();
  const toast = useToast();
  const [section, setSection] = useState("overview");
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [creds, setCreds] = useState(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [dark, setDark] = useState(readDark);
  const [refreshing, setRefreshing] = useState(false);
  const officer = useMemo(readOfficer, []);

  const res = useResource("/staff", { select: (d) => d.data || [], refreshMs: 60000 });
  const [run, busy] = useAction(toast);
  const inflight = useRef(false);

  const staff = res.data || EMPTY;
  const departments = useMemo(() => departmentsOf(staff), [staff]);
  const selected = useMemo(() => (openId ? staff.find((s) => staffId(s) === openId) || null : null), [staff, openId]);
  const watch = useMemo(() => staff.filter((s) => s.status === "probation" || s.status === "on-leave").length, [staff]);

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

  // One write at a time: run the request, toast the outcome, then reload the list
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

  const addEmployee = async (data) => {
    const out = await write(() => api.post("/staff", data), (r) => r?.data?.message || "Employee added");
    if (!out) return;
    setAdding(false);
    // Defensive: if the server ever reports that the login email was not sent
    // and includes a temporary password, show it once.
    const body = out?.data || {};
    const password = body.temporaryPassword || body.tempPassword || body.password;
    if (body.emailSent === false && password) {
      setCreds({ name: fullName(data), email: data.email, password });
    } else if (data.employeeType === "teaching") {
      toast(`Login details were emailed to ${data.email}.`, "info");
    }
  };
  const saveEmployee = (s, data) => write(() => api.put(`/staff/${staffId(s)}`, data), `${fullName(s)} updated`);
  const changeStatus = (s, status, reason) =>
    write(() => api.put(`/staff/${staffId(s)}/status`, { status, reason }), `${fullName(s)} is now ${statusLabel(status).toLowerCase()}`);

  const refreshNow = async () => {
    setRefreshing(true);
    await res.refresh();
    setRefreshing(false);
  };
  const logout = () => {
    clearSession();
    navigate("/academy/admin/login");
  };
  const open = (id) => setOpenId(id);

  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, badge: watch || undefined },
    { id: "directory", label: "Directory", icon: Users },
  ];
  const [title, subtitle] = TITLES[section];

  return (
    <>
      <AppShell
        brand={{ name: "Nic Maurice Nursing Academy", sub: "Human resources" }}
        nav={nav}
        active={section}
        onNav={setSection}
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
            <Button size="sm" variant="primary" icon={UserPlus} onClick={() => setAdding(true)}>Add employee</Button>
          </>
        }
      >
        {res.error && res.data !== null && (
          <p role="alert" className="rounded-lg border border-bad/40 bg-bad-soft px-4 py-2 text-sm text-bad">
            The latest refresh failed: {res.error}. You are seeing the last data that loaded.
          </p>
        )}
        {section === "overview" && (
          <Overview res={res} staff={staff} onOpen={open} onAdd={() => setAdding(true)} onDirectory={() => setSection("directory")} />
        )}
        {section === "directory" && <Directory res={res} staff={staff} onOpen={open} onAdd={() => setAdding(true)} />}
      </AppShell>

      <StaffDrawer
        key={openId || "none"}
        staff={selected}
        departments={departments}
        busy={busy}
        dark={dark}
        onClose={() => setOpenId(null)}
        onSave={saveEmployee}
        onStatus={changeStatus}
      />
      <Drawer open={adding} dark={dark} onClose={busy ? () => {} : () => setAdding(false)} title="Add employee" description="Teaching staff receive a faculty portal login by email.">
        {adding && <StaffForm departments={departments} busy={busy} submitLabel="Add employee" onCancel={() => setAdding(false)} onSubmit={addEmployee} />}
      </Drawer>
      <CredentialsModal creds={creds} dark={dark} onClose={() => setCreds(null)} />
      <ChangePasswordButton endpoint="/admin/change-password" open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}

export default function HrOfficer() {
  return (
    <ToastProvider>
      <Console />
    </ToastProvider>
  );
}
