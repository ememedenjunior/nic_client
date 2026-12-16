import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { ArrowLeft, FileText, GraduationCap, Home, Info, Phone } from "lucide-react";
import api, { clearSession } from "../../utils/api";
import useResource, { useAction } from "../../hooks/useResource";
import { refreshSite } from "../../hooks/useSite";
import { AppShell, Button, Card, Chip, ErrorState, Field, Input, Skeleton, Textarea, ToastProvider, useToast } from "../../components/ui";

// SuperAdmin: edit everything the public website shows. Structured blocks have
// plain fields; the long lists are edited as JSON and checked by the server.
const GROUPS = [
  {
    id: "contact", label: "Contact and footer", icon: Phone,
    subtitle: "Details shown in the website header and footer",
    blocks: [
      { key: "contact", title: "Contact details", help: "One entry per line, up to 10 lines per field.", kind: "contact" },
      { key: "social", title: "Social media links", help: "Only links you add here are shown. Each must start with http:// or https://.", kind: "social" },
      { key: "footer", title: "Footer", kind: "footer" },
    ],
  },
  {
    id: "about", label: "About page", icon: Info,
    subtitle: "Statistics, leadership and testimonials",
    blocks: [
      { key: "stats", title: "Statistics", kind: "json" },
      { key: "leadership", title: "Leadership team", kind: "json" },
      { key: "testimonials", title: "Testimonials", kind: "json" },
    ],
  },
  {
    id: "home", label: "Academy home", icon: Home,
    subtitle: "Programs and testimonials on the home page",
    blocks: [
      { key: "homePrograms", title: "Programs", kind: "json" },
      { key: "homeTestimonials", title: "Testimonials", kind: "json" },
    ],
  },
  {
    id: "spec", label: "Specializations", icon: GraduationCap,
    subtitle: "Programs, specializations, faculty and clinical partners",
    blocks: [
      { key: "programs", title: "Programs", kind: "json" },
      { key: "specializations", title: "Specializations", kind: "json" },
      { key: "faculty", title: "Faculty", kind: "json" },
      { key: "partners", title: "Clinical partners", kind: "json" },
    ],
  },
  {
    id: "admissions", label: "Admissions", icon: FileText,
    subtitle: "Requirements, tuition, financial aid and accommodation",
    blocks: [
      { key: "admissionRequirements", title: "Requirements and deadlines", kind: "json" },
      { key: "tuition", title: "Tuition and fees", help: "Set the currency here.", kind: "json" },
      { key: "financialAid", title: "Financial aid", kind: "json" },
      { key: "accommodation", title: "Accommodation and meals", kind: "json" },
    ],
  },
];

const THEME_KEY = "siteContentTheme";
const SOCIAL = ["Facebook", "Twitter", "LinkedIn", "Instagram", "YouTube"];
const CONTACT_FIELDS = [["address", "Address"], ["phones", "Phone numbers"], ["emails", "Email addresses"], ["hours", "Office hours"]];
const FOOTER_FIELDS = [["tagline", "Tagline"], ["accreditation", "Accreditation statement", "Leave empty to hide it."], ["rcNumber", "RC number"]];
const lines = (v) => (v || []).join("\n");
const toLines = (t) => t.split("\n").map((x) => x.trim()).filter(Boolean);

// Server value -> editable draft
const toDraft = (kind, v) => {
  if (v === undefined) return null;
  if (kind === "contact") return { address: lines(v.address), phones: lines(v.phones), emails: lines(v.emails), hours: lines(v.hours) };
  if (kind === "social") return Object.fromEntries(SOCIAL.map((n) => [n, (v.find((s) => s.name === n) || {}).url || ""]));
  if (kind === "footer") return { tagline: v.tagline || "", accreditation: v.accreditation || "", rcNumber: v.rcNumber || "" };
  return JSON.stringify(v, null, 2);
};
// Draft -> request body. Throws on invalid JSON.
const toData = (kind, d) => {
  if (kind === "contact") return { address: toLines(d.address), phones: toLines(d.phones), emails: toLines(d.emails), hours: toLines(d.hours) };
  if (kind === "social") return SOCIAL.filter((n) => d[n].trim()).map((n) => ({ name: n, url: d[n].trim() }));
  if (kind === "footer") return d;
  return JSON.parse(d);
};

function Block({ block, value, onDirty, onSaved, hidden }) {
  const toast = useToast();
  const [run, busy] = useAction(toast);
  const base = useMemo(() => (value === undefined ? null : JSON.stringify(toDraft(block.kind, value))), [value, block.kind]);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");

  // Reset the draft only when this block's own server value changes, so saving
  // one block never discards unsaved edits in another.
  useEffect(() => {
    setDraft(base === null ? null : JSON.parse(base));
    setError("");
  }, [base]);

  const dirty = draft !== null && JSON.stringify(draft) !== base;
  useEffect(() => {
    onDirty(block.key, dirty);
  }, [dirty, block.key, onDirty]);

  const setField = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  const save = async () => {
    if (busy) return;
    let data;
    try {
      data = toData(block.kind, draft);
    } catch {
      setError("This is not valid JSON. Check for a missing comma, bracket or quote, then save again.");
      return;
    }
    setError("");
    const ok = await run(() => api.put(`/site/${block.key}`, { data }), `${block.title} saved. The website shows it within about a minute.`);
    if (ok) onSaved();
  };

  const reset = () => {
    setDraft(JSON.parse(base));
    setError("");
  };

  return (
    <div hidden={hidden}>
      <Card
        title={block.title}
        description={block.help}
        action={dirty ? <Chip tone="warning">Unsaved changes</Chip> : draft !== null ? <Chip>Saved</Chip> : null}
      >
        {draft === null ? (
          <div className="space-y-3"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-4"
            noValidate
          >
            <fieldset disabled={busy} className="space-y-4">
              <legend className="sr-only">{block.title}</legend>
              {block.kind === "contact" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {CONTACT_FIELDS.map(([k, label]) => (
                    <Field key={k} label={label}>
                      {(id) => <Textarea id={id} rows={3} value={draft[k]} onChange={setField(k)} />}
                    </Field>
                  ))}
                </div>
              )}
              {block.kind === "social" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {SOCIAL.map((n) => (
                    <Field key={n} label={n}>
                      {(id) => <Input id={id} type="url" placeholder="https://" value={draft[n]} onChange={setField(n)} />}
                    </Field>
                  ))}
                </div>
              )}
              {block.kind === "footer" && (
                <div className="grid gap-4">
                  {FOOTER_FIELDS.map(([k, label, hint]) => (
                    <Field key={k} label={label} hint={hint}>
                      {(id) => <Input id={id} value={draft[k]} onChange={setField(k)} />}
                    </Field>
                  ))}
                </div>
              )}
              {block.kind === "json" && (
                <Field label="Content (JSON)" hint="Edit the values and keep the structure. The server checks it when you save." error={error}>
                  {(id) => (
                    <Textarea
                      id={id}
                      rows={16}
                      spellCheck={false}
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        setError("");
                      }}
                      aria-invalid={!!error}
                      className="min-h-[320px] font-mono text-xs"
                    />
                  )}
                </Field>
              )}
            </fieldset>
            {error && block.kind !== "json" && <p role="alert" className="text-sm text-bad">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" onClick={reset} disabled={!dirty || busy}>Discard changes</Button>
              <Button type="submit" variant="primary" loading={busy} disabled={!dirty}>Save</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

function Editor() {
  const navigate = useNavigate();
  const [group, setGroup] = useState(GROUPS[0].id);
  const [dirtyKeys, setDirtyKeys] = useState({});
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark";
    } catch {
      return false;
    }
  });
  const res = useResource("/site", { select: (d) => d.content || {} });
  const content = res.data;

  const onDirty = useCallback((key, v) => setDirtyKeys((d) => (!!d[key] === v ? d : { ...d, [key]: v })), []);
  const onSaved = useCallback(() => {
    refreshSite().catch(() => {});
    res.refresh();
  }, [res]);

  const dirtyCount = Object.values(dirtyKeys).filter(Boolean).length;
  useEffect(() => {
    if (!dirtyCount) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyCount]);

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

  const officer = useMemo(() => {
    try {
      const d = JSON.parse(Cookies.get("data") || "null");
      return d ? { name: d.fullName || d.name || d.id || "Signed in", sub: d.role } : null;
    } catch {
      return null;
    }
  }, []);

  const nav = GROUPS.map((g) => ({
    id: g.id,
    label: g.label,
    icon: g.icon,
    badge: g.blocks.filter((b) => dirtyKeys[b.key]).length || undefined,
  }));
  const active = GROUPS.find((g) => g.id === group);

  const leave = () => {
    if (dirtyCount && !window.confirm("You have unsaved changes. Leave without saving?")) return false;
    return true;
  };

  return (
    <AppShell
      brand={{ name: "Nic Maurice Nursing Academy", sub: "Website content" }}
      nav={nav}
      active={group}
      onNav={setGroup}
      user={officer}
      onLogout={() => {
        if (!leave()) return;
        clearSession();
        navigate("/academy/admin/login");
      }}
      dark={dark}
      onToggleTheme={toggleTheme}
      title={active.label}
      subtitle={active.subtitle}
      actions={
        <Button size="sm" icon={ArrowLeft} onClick={() => leave() && navigate("/academy/admin/admission")}>Back to dashboard</Button>
      }
    >
      {content === null && res.error ? (
        <Card><ErrorState message={`${res.error} Check your connection, then try again.`} onRetry={res.reload} /></Card>
      ) : (
        <>
          <p className="text-sm text-muted">Everything the public website shows comes from here. Each block is saved on its own, and changes appear within about a minute.</p>
          {res.error && content !== null && (
            <p role="alert" className="rounded-lg border border-bad/40 bg-bad-soft px-4 py-2 text-sm text-bad">The latest refresh failed: {res.error}</p>
          )}
          {GROUPS.map((g) => (
            <div key={g.id} hidden={g.id !== group} className="space-y-6">
              {g.blocks.map((b) => (
                <Block key={b.key} block={b} value={content ? content[b.key] : undefined} onDirty={onDirty} onSaved={onSaved} hidden={g.id !== group} />
              ))}
            </div>
          ))}
        </>
      )}
    </AppShell>
  );
}

export default function SiteContent() {
  return (
    <ToastProvider>
      <Editor />
    </ToastProvider>
  );
}
