import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { AlertCircle, Check, ClipboardCopy, LayoutDashboard, ListChecks, Mail, MailCheck, RefreshCw, UserCheck, UserX, Users } from "lucide-react";
import api, { clearSession } from "../../utils/api";
import useResource, { useAction } from "../../hooks/useResource";
import ChangePasswordButton from "../../components/ChangePasswordButton";
import SiteContentLink from "../../components/SiteContentLink";
import {
  AppShell, Avatar, Button, Card, Chip, ConfirmDialog, DataTable, Drawer, EmptyState, ErrorState, Field, Modal,
  SearchInput, StatStrip, StatusChip, Tabs, Textarea, ToastProvider, cx, fmt, useDebounced, useToast,
} from "../../components/ui";

const THEME_KEY = "admissionsTheme";
const PAGE_SIZE = 100;
const REASON_MAX = 500;

const fullName = (a) => `${a.firstName || ""} ${a.lastName || ""}`.trim() || a.email;
const isUnverified = (a) => a.applicationStatus === "Pending" && !a.emailVerified;
const isReady = (a) => a.applicationStatus === "Pending" && a.emailVerified;

// Queue tabs: how each one picks applicants from the fetched list
const QUEUES = [
  { id: "verify", label: "Needs verification", stat: "awaitingVerification", match: isUnverified, oldestFirst: true,
    empty: ["No applications waiting for verification", "Applicants appear here until they verify their email address."] },
  { id: "ready", label: "Ready for review", stat: "readyForReview", match: isReady, oldestFirst: true,
    empty: ["Nothing waiting for review", "Verified applications appear here, oldest first."] },
  { id: "review", label: "Under review", stat: "underReview", match: (a) => a.applicationStatus === "Under Review", oldestFirst: true,
    empty: ["No applications under review", "Move a verified application to review to see it here."] },
  { id: "accepted", label: "Accepted", stat: "accepted", match: (a) => a.applicationStatus === "Accepted",
    empty: ["No admitted students yet", "Applicants you admit are listed here with their student IDs."] },
  { id: "rejected", label: "Rejected", stat: "rejected", match: (a) => a.applicationStatus === "Rejected",
    empty: ["No rejected applications", "Rejected applications and their reasons are listed here."] },
  { id: "all", label: "All", stat: "total", match: () => true, empty: ["No applications yet", "Applications appear here as soon as someone applies."] },
];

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

/* ------------------------------ small pieces ------------------------------- */
function CopyButton({ value, label }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Could not copy automatically. Select the text and copy it by hand.", "error");
    }
  };
  return (
    <Button size="sm" icon={copied ? Check : ClipboardCopy} onClick={copy} aria-label={label}>
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

const EmailChip = ({ a }) =>
  a.emailVerified ? <Chip tone="success">Verified</Chip> : <Chip tone="warning">Not verified</Chip>;

function DefList({ rows }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-muted">{k}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-ink">{v || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }) {
  return (
    <section className="border-t border-line pt-5">
      <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

/* -------------------------------- modals ---------------------------------- */
// Shown once when the server could not email the student their login details
function CredentialsModal({ creds, onClose, dark }) {
  return (
    <Modal
      open={!!creds}
      onClose={onClose}
      dark={dark}
      size="sm"
      title="Give these login details to the student"
      footer={<Button variant="primary" onClick={onClose}>I have saved these details</Button>}
    >
      {creds && (
        <div className="space-y-4">
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-warn-soft p-3 text-sm text-warn">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>The email could not be sent to {creds.email}. Give these details to {creds.name} yourself. The password is shown only once.</span>
          </p>
          {[["Student ID", creds.studentId], ["Temporary password", creds.tempPassword]].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
              <div className="min-w-0">
                <p className="text-xs text-muted">{k}</p>
                <p className="select-all break-all font-mono text-base font-semibold text-ink">{v}</p>
              </div>
              <CopyButton value={v} label={`Copy ${k.toLowerCase()}`} />
            </div>
          ))}
          <CopyButton value={`Student ID: ${creds.studentId}\nTemporary password: ${creds.tempPassword}`} label="Copy both" />
          <p className="text-xs text-muted">
            The student must choose a new password at first sign-in. If you lose this password, use &ldquo;Resend login details&rdquo; on the application to issue a new one.
          </p>
        </div>
      )}
    </Modal>
  );
}

function RejectModal({ open, applicant, busy, onClose, onSubmit, dark }) {
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (open) setReason("");
  }, [open]);
  const trimmed = reason.trim();
  return (
    <Modal
      open={open}
      onClose={onClose}
      dark={dark}
      size="sm"
      title="Reject application"
      description={applicant ? `${fullName(applicant)} · ${applicant.programAppliedFor}` : undefined}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="danger" loading={busy} disabled={!trimmed} onClick={() => onSubmit(trimmed)}>Reject application</Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmed && !busy) onSubmit(trimmed);
        }}
      >
        <Field label="Reason" required hint="The applicant receives this reason by email.">
          {(id) => (
            <>
              <Textarea id={id} value={reason} maxLength={REASON_MAX} onChange={(e) => setReason(e.target.value)} autoFocus rows={5} />
              <p className={cx("text-right text-xs", reason.length >= REASON_MAX ? "text-bad" : "text-muted")} aria-live="polite">
                {reason.length}/{REASON_MAX}
              </p>
            </>
          )}
        </Field>
      </form>
    </Modal>
  );
}

/* ----------------------------- application detail --------------------------- */
function Detail({ a, busy, onVerify, onReview, onAdmit, onReject, onResend }) {
  const next = {
    Pending: a.emailVerified
      ? "The email address is verified. Move the application to review to start assessing it. The applicant is told by email."
      : "The applicant has not verified their email address yet, so this application cannot be reviewed. If you have confirmed the address another way, mark it as verified.",
    "Under Review": "Admit the student to create their account and email their login details, or reject the application with a reason.",
    Accepted: "This applicant has been admitted and has a student account.",
    Rejected: "This application was rejected.",
  }[a.applicationStatus];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip status={a.applicationStatus} />
        <EmailChip a={a} />
      </div>
      {next && <p className="text-sm text-muted">{next}</p>}

      {isUnverified(a) && (
        <div className="flex flex-wrap gap-2">
          <Button icon={MailCheck} disabled={busy} onClick={onVerify}>Mark email as verified</Button>
          <Button variant="danger" icon={UserX} disabled={busy} onClick={onReject}>Reject application</Button>
        </div>
      )}
      {isReady(a) && (
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={ListChecks} loading={busy} onClick={onReview}>Move to review</Button>
          <Button variant="danger" icon={UserX} disabled={busy} onClick={onReject}>Reject application</Button>
        </div>
      )}
      {a.applicationStatus === "Under Review" && (
        <div className="flex flex-wrap gap-2">
          <Button variant="success" icon={UserCheck} disabled={busy} onClick={onAdmit}>Admit student</Button>
          <Button variant="danger" icon={UserX} disabled={busy} onClick={onReject}>Reject application</Button>
        </div>
      )}

      {a.applicationStatus === "Accepted" && (
        <div className="space-y-3 rounded-lg border border-line bg-sunken/50 p-4">
          <DefList rows={[["Student ID", a.studentId], ["Admitted", fmt.dateTime(a.admittedAt)]]} />
          <div className="flex flex-wrap items-center gap-2">
            <Button icon={Mail} disabled={busy} onClick={onResend}>Resend login details</Button>
            <span className="text-xs text-muted">Issues a new temporary password.</span>
          </div>
        </div>
      )}
      {a.applicationStatus === "Rejected" && (
        <div className="rounded-lg border border-bad/30 bg-bad-soft p-4">
          <p className="text-xs text-bad">Reason given{a.reviewedAt ? ` on ${fmt.date(a.reviewedAt)}` : ""}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{a.rejectionReason || "No reason was recorded."}</p>
        </div>
      )}

      <Section title="Contact">
        <DefList rows={[["Email", a.email], ["Phone", a.phoneNumber], ["Address", a.address]]} />
      </Section>
      <Section title="Personal">
        <DefList rows={[["Gender", a.gender && a.gender.replace(/^./, (c) => c.toUpperCase())], ["Date of birth", fmt.date(a.dateOfBirth)]]} />
      </Section>
      <Section title="Education">
        <DefList rows={[["Highest qualification", a.highestQualification], ["Institution", a.institutionAttended], ["Graduation year", a.graduationYear]]} />
      </Section>
      <Section title="Application">
        <DefList
          rows={[
            ["Program", a.programAppliedFor],
            ["Intake year", a.intakeYear],
            ["Applied", fmt.dateTime(a.createdAt)],
            ["Last reviewed", a.reviewedAt ? fmt.dateTime(a.reviewedAt) : "Not yet"],
          ]}
        />
      </Section>
    </div>
  );
}

/* --------------------------------- overview -------------------------------- */
function Overview({ stats, list, onOpenQueue, onOpen }) {
  const s = stats.data;
  const loading = stats.loading && !s;
  const latest = (list.data || []).slice(0, 5);
  const attention = [
    { id: "ready", label: "Ready to move to review", n: s?.readyForReview },
    { id: "review", label: "Under review, awaiting a decision", n: s?.underReview },
    { id: "verify", label: "Waiting for email verification", n: s?.awaitingVerification },
  ];

  if (stats.error && !s) return <Card><ErrorState message={stats.error} onRetry={stats.reload} /></Card>;

  return (
    <>
      <StatStrip
        loading={loading}
        items={[
          { label: "Total applications", value: s && fmt.number(s.total) },
          { label: "Awaiting verification", value: s?.awaitingVerification, hint: "Applicants who have not verified their email" },
          { label: "Ready for review", value: s?.readyForReview, tone: "warn", hint: "Verified, not yet reviewed" },
          { label: "Under review", value: s?.underReview },
        ]}
      />
      <StatStrip
        loading={loading}
        items={[
          { label: "Accepted", value: s && fmt.number(s.accepted) },
          { label: "Rejected", value: s && fmt.number(s.rejected) },
          { label: "Acceptance rate", value: s && (s.acceptanceRate === null ? "–" : `${s.acceptanceRate}%`), hint: "Of decided applications" },
          { label: "Applied in the last 7 days", value: s && fmt.number(s.last7Days) },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Applications by program" description="Largest programs first" flush className="xl:col-span-2">
          <DataTable
            rowKey="program"
            loading={loading}
            rows={s?.byProgram || []}
            empty={<EmptyState title="No applications yet" body="Program totals appear once applications arrive." />}
            columns={[
              { key: "program", header: "Program" },
              { key: "total", header: "Applications", align: "right", render: (r) => fmt.number(r.total) },
              { key: "accepted", header: "Accepted", align: "right", render: (r) => fmt.number(r.accepted) },
              { key: "rate", header: "Share accepted", align: "right", render: (r) => (r.total ? `${Math.round((r.accepted / r.total) * 100)}%` : "–") },
            ]}
          />
        </Card>

        <div className="space-y-6">
          <Card title="Needs attention" flush>
            <ul className="divide-y divide-line">
              {attention.map((x) => (
                <li key={x.id}>
                  <button
                    onClick={() => onOpenQueue(x.id)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-sunken/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                  >
                    <span>{x.label}</span>
                    <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold text-ink">{x.n ?? "–"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Applications by intake year" flush>
            {s && s.byIntake.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted">No intake data yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {(s?.byIntake || []).map((r) => (
                  <li key={r.year} className="flex items-center justify-between px-5 py-3 text-sm">
                    <span>{r.year}</span>
                    <span className="font-medium">{fmt.number(r.total)}</span>
                  </li>
                ))}
                {loading && <li className="px-5 py-4 text-sm text-muted">Loading</li>}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card title="Latest applications" flush>
        {list.loading && !list.data ? (
          <p className="px-5 py-4 text-sm text-muted">Loading</p>
        ) : latest.length === 0 ? (
          <EmptyState title="No applications yet" />
        ) : (
          <ul className="divide-y divide-line">
            {latest.map((a) => (
              <li key={a._id}>
                <button
                  onClick={() => onOpen(a._id)}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sunken/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                >
                  <Avatar name={fullName(a)} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{fullName(a)}</span>
                    <span className="block truncate text-xs text-muted">{a.programAppliedFor} · {fmt.ago(a.createdAt)}</span>
                  </span>
                  <StatusChip status={a.applicationStatus} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

/* ---------------------------------- queue ---------------------------------- */
function Queue({ stats, list, tab, setTab, query, setQuery, onOpen }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const q = useDebounced(query.trim().toLowerCase(), 250);
  const queue = QUEUES.find((x) => x.id === tab);

  useEffect(() => setLimit(PAGE_SIZE), [tab, q]);

  const rows = useMemo(() => {
    const all = (list.data || []).filter(queue.match);
    const found = q
      ? all.filter((a) => [fullName(a), a.email, a.programAppliedFor, a.studentId, a.phoneNumber].some((v) => String(v || "").toLowerCase().includes(q)))
      : all;
    if (!queue.oldestFirst) return found;
    return [...found].sort((x, y) => new Date(x.createdAt) - new Date(y.createdAt));
  }, [list.data, queue, q]);

  const tabs = QUEUES.map((x) => ({ id: x.id, label: x.label, count: stats.data ? stats.data[x.stat] : undefined }));
  const shown = rows.slice(0, limit);

  return (
    <Card flush>
      <div className="space-y-3 px-5 pt-3">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, email, program or student ID" className="w-full sm:w-96" />
          <p className="text-xs text-muted" aria-live="polite">
            {list.data ? `${rows.length} ${rows.length === 1 ? "application" : "applications"}${queue.oldestFirst ? ", oldest first" : ""}` : ""}
          </p>
        </div>
      </div>
      <div className="border-t border-line">
        {list.error && list.data && (
          <p role="alert" className="flex items-center gap-2 bg-warn-soft px-5 py-2 text-sm text-warn">
            <AlertCircle size={14} /> Could not refresh the list ({list.error}). Showing the last loaded data.
            <button className="ml-auto font-medium underline" onClick={list.reload}>Try again</button>
          </p>
        )}
        {list.error && !list.data ? (
          <ErrorState message={list.error} onRetry={list.reload} />
        ) : (
          <>
            <DataTable
              loading={list.loading && !list.data}
              rows={shown}
              onRowClick={(r) => onOpen(r._id)}
              empty={
                q ? (
                  <EmptyState title="No applications match your search" body={`Nothing in "${queue.label}" matches "${query.trim()}".`} action={<Button onClick={() => setQuery("")}>Clear search</Button>} />
                ) : (
                  <EmptyState title={queue.empty[0]} body={queue.empty[1]} icon={Users} />
                )
              }
              columns={[
                {
                  key: "name",
                  header: "Applicant",
                  render: (a) => (
                    <div className="flex items-center gap-3">
                      <Avatar name={fullName(a)} size={32} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{fullName(a)}</p>
                        <p className="truncate text-xs text-muted">{a.email}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: "program",
                  header: "Program",
                  render: (a) => (
                    <div>
                      <p className="max-w-[260px] truncate">{a.programAppliedFor}</p>
                      <p className="text-xs text-muted">Intake {a.intakeYear}</p>
                    </div>
                  ),
                },
                {
                  key: "applied",
                  header: "Applied",
                  render: (a) => (
                    <div>
                      <p>{fmt.date(a.createdAt)}</p>
                      <p className="text-xs text-muted">{fmt.ago(a.createdAt)}</p>
                    </div>
                  ),
                },
                { key: "email", header: "Email", render: (a) => <EmailChip a={a} /> },
                { key: "status", header: "Status", render: (a) => <StatusChip status={a.applicationStatus} /> },
              ]}
            />
            {rows.length > shown.length && (
              <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted">
                <span>Showing {shown.length} of {rows.length}</span>
                <Button size="sm" onClick={() => setLimit((l) => l + PAGE_SIZE)}>Show more</Button>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

/* --------------------------------- dashboard -------------------------------- */
function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [section, setSection] = useState("overview");
  const [tab, setTab] = useState("ready");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [confirm, setConfirm] = useState(null); // "verify" | "admit" | "resend"
  const [rejectOpen, setRejectOpen] = useState(false);
  const [creds, setCreds] = useState(null);
  const [pwOpen, setPwOpen] = useState(false);
  const [dark, setDark] = useState(readDark);
  const [refreshing, setRefreshing] = useState(false);
  const officer = useMemo(readOfficer, []);

  const stats = useResource("/applicant/stats", { select: (d) => d.stats, refreshMs: 60000 });
  const list = useResource("/applicant/", { select: (d) => d.data || [], refreshMs: 60000 });
  const [run, busy] = useAction(toast);
  const inflight = useRef(false);

  const selected = useMemo(() => (list.data || []).find((a) => a._id === selectedId) || null, [list.data, selectedId]);

  // The detail drawer closes itself if the application vanishes from the list
  useEffect(() => {
    if (selectedId && list.data && !selected) setSelectedId(null);
  }, [selectedId, selected, list.data]);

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

  const reloadAll = () => Promise.all([list.refresh(), stats.refresh()]);
  const refreshNow = async () => {
    setRefreshing(true);
    await reloadAll();
    setRefreshing(false);
  };

  // One write at a time: a second click while a request is running is ignored.
  // The lists are reloaded afterwards even on failure, so a 409 (someone else
  // changed the application) leaves the screen showing the current state.
  const act = async (fn, success) => {
    if (inflight.current) return false;
    inflight.current = true;
    try {
      const res = await run(fn, success);
      await reloadAll();
      return res;
    } finally {
      inflight.current = false;
    }
  };

  const messageOf = (r) => r?.data?.message;
  const id = selected?._id;

  const verify = async () => {
    if (await act(() => api.post(`/applicant/verify/${id}`), messageOf)) setConfirm(null);
  };
  const review = () => act(() => api.post(`/applicant/review-admission/${id}`), messageOf);
  const showCreds = (res, a) => {
    if (res?.data?.tempPassword) setCreds({ studentId: res.data.studentId, tempPassword: res.data.tempPassword, name: fullName(a), email: a.email });
  };
  const admit = async () => {
    const a = selected;
    const res = await act(
      () => api.post(`/applicant/confirm-admission/${id}`),
      (r) => (r.data.emailSent === false ? "Student admitted. The login email could not be sent." : "Student admitted. Login details were emailed."),
    );
    if (res) {
      setConfirm(null);
      showCreds(res, a);
    }
  };
  const resend = async () => {
    const a = selected;
    const res = await act(
      () => api.post(`/applicant/resend-credentials/${id}`),
      (r) => (r.data.emailSent === false ? "A new password was set, but the email could not be sent." : messageOf(r)),
    );
    if (res) {
      setConfirm(null);
      showCreds(res, a);
    }
  };
  const reject = async (reason) => {
    const res = await act(() => api.put(`/applicant/reject-admission/${id}`, { reason }), messageOf);
    if (res) setRejectOpen(false);
  };

  // Escape on a modal must not also close the drawer underneath it
  const modalOpen = useRef(false);
  modalOpen.current = !!(confirm || rejectOpen || creds);
  const closeDrawer = useCallback(() => {
    if (!modalOpen.current) setSelectedId(null);
  }, []);
  const closeConfirm = useCallback(() => setConfirm(null), []);
  const closeReject = useCallback(() => setRejectOpen(false), []);
  const closeCreds = useCallback(() => setCreds(null), []);

  const logout = () => {
    clearSession();
    navigate("/academy/admin/login");
  };

  const openQueue = (id2) => {
    setTab(id2);
    setSection("applications");
  };

  const s = stats.data;
  const todo = s ? s.readyForReview + s.underReview : 0;
  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "applications", label: "Applications", icon: Users, badge: todo || undefined },
  ];
  const name = selected ? fullName(selected) : "";

  return (
    <>
      <AppShell
        brand={{ name: "Nic Maurice Nursing Academy", sub: "Admissions" }}
        nav={nav}
        active={section}
        onNav={setSection}
        user={officer}
        onLogout={logout}
        onChangePassword={() => setPwOpen(true)}
        dark={dark}
        onToggleTheme={toggleTheme}
        title={section === "overview" ? "Admissions overview" : "Applications"}
        subtitle={section === "overview" ? "Where applications stand today" : "Verify, review and decide on applications"}
        actions={
          <>
            <SiteContentLink className="px-2 text-sm font-medium text-brand-strong hover:underline" />
            <Button size="sm" icon={RefreshCw} loading={refreshing} onClick={refreshNow}>Refresh</Button>
          </>
        }
      >
        {section === "overview" ? (
          <Overview stats={stats} list={list} onOpenQueue={openQueue} onOpen={setSelectedId} />
        ) : (
          <Queue stats={stats} list={list} tab={tab} setTab={setTab} query={query} setQuery={setQuery} onOpen={setSelectedId} />
        )}
      </AppShell>

      <Drawer open={!!selected} onClose={closeDrawer} dark={dark} title={name} description={selected ? `${selected.programAppliedFor} · intake ${selected.intakeYear}` : undefined}>
        {selected && (
          <Detail
            a={selected}
            busy={busy}
            onVerify={() => setConfirm("verify")}
            onReview={review}
            onAdmit={() => setConfirm("admit")}
            onReject={() => setRejectOpen(true)}
            onResend={() => setConfirm("resend")}
          />
        )}
      </Drawer>

      <ConfirmDialog
        open={confirm === "verify"}
        onClose={closeConfirm}
        title="Mark email as verified"
        tone="primary"
        confirmLabel="Mark as verified"
        body={`Only do this if you have confirmed that ${selected?.email || "this address"} belongs to the applicant, for example by phone. They will not need to use the link in the email.`}
        onConfirm={verify}
      />
      <ConfirmDialog
        open={confirm === "admit"}
        onClose={closeConfirm}
        title="Admit student"
        tone="success"
        confirmLabel="Admit student"
        body={`Admitting ${name} creates a student account for ${selected?.programAppliedFor || "the program"} and emails a student ID and temporary password to ${selected?.email || "the applicant"}. The student must choose a new password when they first sign in. This cannot be undone.`}
        onConfirm={admit}
      />
      <ConfirmDialog
        open={confirm === "resend"}
        onClose={closeConfirm}
        title="Resend login details"
        tone="primary"
        confirmLabel="Send new login details"
        body={`This sets a new temporary password for ${name} (student ID ${selected?.studentId || ""}) and emails it to ${selected?.email || "them"}. The old password stops working and they must change the new one at sign-in.`}
        onConfirm={resend}
      />
      <RejectModal open={rejectOpen} applicant={selected} busy={busy} onClose={closeReject} onSubmit={reject} dark={dark} />
      <CredentialsModal creds={creds} onClose={closeCreds} dark={dark} />
      <ChangePasswordButton endpoint="/admin/change-password" open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}

export default function AdmissionsDashboard() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
