import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Cookies from "js-cookie";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, ShieldAlert } from "lucide-react";
import api, { clearSession, errorMessage } from "../utils/api";

// Shared "Change password" button + dialog for students, lecturers and admins.
// `endpoint` is the role's change-password route. The server signs the old
// session out when the password changes, so it sends back a fresh token.
//
// Modes
//  - default: a button that opens an optional dialog
//  - controlled: pass `open` and `onClose` (no button is rendered)
//  - forced (`openOnMount`): first-login flow. The dialog opens immediately,
//    cannot be dismissed, and offers "Sign out" instead of "Cancel".
const EMPTY = { currentPassword: "", newPassword: "", confirm: "" };
const cookieOpts = { expires: 1, sameSite: "strict", secure: typeof window !== "undefined" && window.location.protocol === "https:" };

function PasswordField({ label, hint, value, onChange, autoComplete, inputRef, show, onToggle, error }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required
          maxLength={128}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? "true" : undefined}
          className="h-10 w-full rounded-lg border border-line bg-surface px-3 pr-10 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? "Hide passwords" : "Show passwords"}
          className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default function ChangePasswordButton({
  endpoint,
  className = "",
  label = "Change password",
  openOnMount = false,
  open: controlledOpen,
  onClose,
}) {
  const forced = openOnMount;
  const controlled = controlledOpen !== undefined;
  const [innerOpen, setInnerOpen] = useState(openOnMount);
  const open = controlled ? controlledOpen : innerOpen;
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const firstRef = useRef(null);
  const submitting = useRef(false);
  const timer = useRef(null);
  const titleId = useId();

  const close = () => {
    if (busy) return;
    clearTimeout(timer.current);
    setInnerOpen(false);
    setForm(EMPTY);
    setError("");
    setDone(false);
    setShow(false);
    onClose && onClose();
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return undefined;
    firstRef.current?.focus();
    if (forced && !done) return undefined;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, forced, done, busy]);

  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (error) setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting.current) return;
    setError("");
    if (form.newPassword.length < 8) return setError("The new password must be at least 8 characters.");
    if (form.newPassword === form.currentPassword) return setError("Choose a new password that is different from the current one.");
    if (form.newPassword !== form.confirm) return setError("The new passwords do not match. Type the same password in both fields.");
    submitting.current = true;
    setBusy(true);
    try {
      const { data } = await api.post(endpoint, {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      // The old token stops working once the password changes: replace it first.
      if (data.token) Cookies.set("token", data.token, cookieOpts);
      try {
        const d = JSON.parse(Cookies.get("data") || "null");
        if (d && d.mustChangePassword) {
          Cookies.set("data", JSON.stringify({ ...d, mustChangePassword: false }), cookieOpts);
        }
      } catch {
        /* cookie not readable: nothing to update */
      }
      setDone(true);
      timer.current = setTimeout(close, 1600);
    } catch (err) {
      setError(errorMessage(err, "Could not change the password. Check your connection and try again."));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const signOut = () => {
    clearSession();
    window.location.assign("/academy/login");
  };

  return (
    <>
      {!controlled && (
        <button type="button" onClick={() => setInnerOpen(true)} className={className || "px-3 py-2 text-sm font-medium text-gray-700 hover:text-blue-600"}>
          {label}
        </button>
      )}
      {open &&
        createPortal(
          <div className="portal fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-4">
            <div className="absolute inset-0 bg-black/50" onClick={forced && !done ? undefined : close} />
            <form
              onSubmit={submit}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className="relative w-full max-w-md space-y-4 rounded-t-2xl bg-surface p-6 text-ink shadow-pop sm:rounded-2xl"
            >
              <div className="flex items-start gap-3">
                {forced && <ShieldAlert size={20} className="mt-1 shrink-0 text-warn" />}
                <div>
                  <h2 id={titleId} className="text-lg font-semibold">{forced ? "Choose a new password" : "Change password"}</h2>
                  {forced && (
                    <p className="mt-1 text-sm text-muted">
                      You signed in with a temporary password. Set your own password now to continue to the portal.
                    </p>
                  )}
                </div>
              </div>

              {done ? (
                <p role="status" className="flex items-center gap-2 rounded-lg bg-ok-soft p-3 text-sm text-ok">
                  <CheckCircle2 size={16} /> Password updated. You can keep using the portal.
                </p>
              ) : (
                <>
                  {error && (
                    <p role="alert" className="flex items-start gap-2 rounded-lg bg-bad-soft p-3 text-sm text-bad">
                      <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
                    </p>
                  )}
                  <PasswordField
                    label={forced ? "Temporary password" : "Current password"}
                    hint={forced ? "The password from your admission email or the one the admissions office gave you." : undefined}
                    value={form.currentPassword}
                    onChange={set("currentPassword")}
                    autoComplete="current-password"
                    inputRef={firstRef}
                    show={show}
                    onToggle={() => setShow((s) => !s)}
                  />
                  <PasswordField
                    label="New password"
                    hint="At least 8 characters."
                    value={form.newPassword}
                    onChange={set("newPassword")}
                    autoComplete="new-password"
                    show={show}
                    onToggle={() => setShow((s) => !s)}
                  />
                  <PasswordField
                    label="Confirm new password"
                    value={form.confirm}
                    onChange={set("confirm")}
                    autoComplete="new-password"
                    show={show}
                    onToggle={() => setShow((s) => !s)}
                  />
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    {forced ? (
                      <button
                        type="button"
                        onClick={signOut}
                        disabled={busy}
                        className="h-10 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
                      >
                        Sign out
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={close}
                        disabled={busy}
                        className="h-10 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-50"
                    >
                      {busy && <Loader2 size={16} className="animate-spin" />}
                      {busy ? "Saving" : "Update password"}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}
