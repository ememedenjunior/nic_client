import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, GraduationCap, MailCheck, MailWarning, Send } from "lucide-react";
import api, { errorMessage } from "../../utils/api";
import { Button, Field, Input, Select, cx } from "../ui";

// Form options (these are choices offered to the applicant, not data points)
const PROGRAMS = [
  { id: "bsn", name: "Bachelor of Science in Nursing (BSN)", duration: "4 years" },
  { id: "msn", name: "Master of Science in Nursing (MSN)", duration: "2 years" },
  { id: "fnp", name: "Family Nurse Practitioner (FNP)", duration: "3 years" },
  { id: "ccrn", name: "Critical Care Nursing (CCRN)", duration: "1 year" },
  { id: "pediatric", name: "Pediatric Nursing", duration: "1 year" },
  { id: "rn-bsn", name: "RN to BSN Bridge Program", duration: "2 years" },
];
const QUALIFICATIONS = ["High school diploma", "Associate degree", "Bachelor's degree", "Master's degree", "Doctoral degree"];
// This year and next, so the form never goes stale
const INTAKES = [0, 1].map((n) => String(new Date().getFullYear() + n));
const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other or prefer not to say" },
];

const STEPS = [
  { id: 1, title: "Personal details", short: "Personal" },
  { id: 2, title: "Education", short: "Education" },
  { id: 3, title: "Program", short: "Program" },
  { id: 4, title: "Review and submit", short: "Review" },
];
const STEP_FIELDS = {
  1: ["firstName", "lastName", "email", "phoneNumber", "dateOfBirth", "gender", "address"],
  2: ["highestQualification", "institutionAttended", "graduationYear"],
  3: ["programAppliedFor", "intakeYear"],
  4: ["agreeTerms"],
};

const INITIAL = {
  firstName: "", lastName: "", email: "", phoneNumber: "", dateOfBirth: "", gender: "",
  address: "", city: "", state: "", country: "",
  highestQualification: "", institutionAttended: "", graduationYear: "",
  programAppliedFor: "", intakeYear: "",
  agreeTerms: false,
};

const thisYear = new Date().getFullYear();
const todayISO = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(name, form) {
  const v = typeof form[name] === "string" ? form[name].trim() : form[name];
  switch (name) {
    case "firstName": return v ? "" : "Enter your first name.";
    case "lastName": return v ? "" : "Enter your last name.";
    case "email":
      if (!v) return "Enter your email address.";
      return EMAIL_RE.test(v) ? "" : "Enter a valid email address, for example name@example.com.";
    case "phoneNumber": {
      if (!v) return "Enter a phone number.";
      const digits = v.replace(/\D/g, "");
      return /^[+\d][\d\s().-]*$/.test(v) && digits.length >= 7 && digits.length <= 15
        ? ""
        : "Enter a valid phone number with 7 to 15 digits.";
    }
    case "dateOfBirth": {
      if (!v) return "Enter your date of birth.";
      const d = new Date(`${v}T00:00:00`);
      if (Number.isNaN(d.getTime())) return "Enter a valid date.";
      if (d.getFullYear() < 1900) return "Enter a year from 1900 onwards.";
      return d < new Date(`${todayISO()}T00:00:00`) ? "" : "Date of birth must be in the past.";
    }
    case "gender": return v ? "" : "Select an option.";
    case "address": return v ? "" : "Enter your street address.";
    case "highestQualification": return v ? "" : "Select your highest qualification.";
    case "institutionAttended": return v ? "" : "Enter the institution you attended.";
    case "graduationYear": {
      if (!v) return "Enter your graduation year.";
      if (!/^\d{4}$/.test(v)) return "Enter a four-digit year, for example 2022.";
      const y = Number(v);
      return y >= 1950 && y <= thisYear + 5 ? "" : `Enter a year between 1950 and ${thisYear + 5}.`;
    }
    case "programAppliedFor": return v ? "" : "Select the program you are applying for.";
    case "intakeYear": return v && /^\d{4}$/.test(v) ? "" : "Select a start year.";
    case "agreeTerms": return v ? "" : "Confirm that your information is accurate to submit.";
    default: return "";
  }
}

/* --------------------------------- layout --------------------------------- */
function Header() {
  return (
    <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-5 sm:px-0">
      <Link to="/academy" className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white"><GraduationCap size={20} /></span>
        <span>
          <span className="block text-sm font-semibold leading-tight">Nic Maurice Nursing Academy</span>
          <span className="block text-xs text-muted">Application</span>
        </span>
      </Link>
      <Link to="/academy/login" className="text-sm font-medium text-brand-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        Student sign-in
      </Link>
    </header>
  );
}

function Progress({ step }) {
  const current = STEPS.find((s) => s.id === step);
  return (
    <nav aria-label="Application progress" className="mb-6">
      <p className="mb-2 text-sm text-muted">
        Step {step} of {STEPS.length}: <span className="font-medium text-ink">{current.title}</span>
      </p>
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => {
          const done = s.id < step;
          const on = s.id === step;
          return (
            <li key={s.id} className="flex flex-1 items-center gap-2" aria-current={on ? "step" : undefined}>
              <span
                className={cx(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  done ? "border-brand bg-brand text-white" : on ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-muted",
                )}
              >
                {done ? <Check size={14} aria-label="Completed" /> : s.id}
              </span>
              <span className={cx("hidden text-sm sm:inline", on ? "font-medium text-ink" : "text-muted")}>{s.short}</span>
              {i < STEPS.length - 1 && <span className={cx("h-px flex-1", done ? "bg-brand" : "bg-line")} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------ success screen ----------------------------- */
function SubmittedScreen({ email, emailSent }) {
  const [state, setState] = useState({ busy: false, ok: "", error: "" });
  const [cooldown, setCooldown] = useState(0);
  const headingRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => headingRef.current?.focus(), []);
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setState({ busy: true, ok: "", error: "" });
    try {
      await api.post("/applicant/resend-verification", { email });
      setState({ busy: false, ok: `If your application is still unverified, a new link is on its way to ${email}.`, error: "" });
      setCooldown(30);
    } catch (err) {
      setState({ busy: false, ok: "", error: errorMessage(err, "Could not send the email. Try again in a few minutes.") });
    } finally {
      busyRef.current = false;
    }
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
      <div className={cx("mb-4 flex h-11 w-11 items-center justify-center rounded-full", emailSent ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>
        {emailSent ? <MailCheck size={22} /> : <MailWarning size={22} />}
      </div>
      <h1 ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight focus:outline-none">
        {emailSent ? "Application received" : "Application received, email not sent"}
      </h1>

      {emailSent ? (
        <p className="mt-2 text-sm text-muted">
          Check your inbox to verify <span className="font-medium text-ink">{email}</span>. Open the email from the admissions team and select the verification link. It expires in 24 hours.
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">
          Your application was saved, but we could not send the verification email to <span className="font-medium text-ink">{email}</span>. Select &ldquo;Resend verification email&rdquo; to try again. If it keeps failing, contact the admissions office.
        </p>
      )}

      <ol className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
        {[
          "Verify your email address using the link we send you.",
          "The admissions team reviews verified applications in the order they arrive.",
          "We email you the decision. If you are admitted, the email includes your student ID and a temporary password.",
        ].map((t, i) => (
          <li key={t} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-semibold text-muted">{i + 1}</span>
            <span className="pt-0.5 text-ink">{t}</span>
          </li>
        ))}
      </ol>

      <div className="mt-6 space-y-3 border-t border-line pt-5">
        {state.ok && <p role="status" className="flex items-start gap-2 rounded-lg bg-ok-soft p-3 text-sm text-ok"><CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {state.ok}</p>}
        {state.error && <p role="alert" className="flex items-start gap-2 rounded-lg bg-bad-soft p-3 text-sm text-bad"><AlertCircle size={16} className="mt-0.5 shrink-0" /> {state.error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant={emailSent ? "secondary" : "primary"} icon={Send} loading={state.busy} disabled={cooldown > 0} onClick={resend}>
            {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend verification email"}
          </Button>
          <Link to="/academy" className="text-sm font-medium text-brand-strong hover:underline">Back to the academy site</Link>
        </div>
        {emailSent && <p className="text-xs text-muted">Nothing in your inbox? Check the spam folder before asking for a new link.</p>}
      </div>
    </div>
  );
}

/* ------------------------------- main form -------------------------------- */
const ApplicationSection = () => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const formRef = useRef(null);
  const headingRef = useRef(null);
  const sending = useRef(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
    if (formError) setFormError("");
  };
  const onChange = (e) => set(e.target.name, e.target.type === "checkbox" ? e.target.checked : e.target.value);
  const onBlur = (e) => {
    const { name } = e.target;
    if (name in INITIAL && form[name] !== "" && name !== "agreeTerms") setErrors((er) => ({ ...er, [name]: validate(name, form) }));
  };

  const validateStep = (s) => {
    const next = {};
    STEP_FIELDS[s].forEach((n) => {
      const msg = validate(n, form);
      if (msg) next[n] = msg;
    });
    setErrors((e) => ({ ...e, ...next }));
    const first = Object.keys(next)[0];
    if (first) {
      requestAnimationFrame(() => formRef.current?.querySelector(`[name="${first}"]`)?.focus());
    }
    return Object.keys(next).length === 0;
  };

  const next = () => validateStep(step) && setStep((s) => Math.min(s + 1, STEPS.length));
  const back = () => setStep((s) => Math.max(s - 1, 1));

  const submit = async () => {
    if (sending.current) return;
    // Check every step so a skipped or stale field cannot slip through
    for (const s of [1, 2, 3, 4]) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }
    sending.current = true;
    setSubmitting(true);
    setFormError("");
    const t = (k) => form[k].trim();
    const payload = {
      firstName: t("firstName"),
      lastName: t("lastName"),
      gender: form.gender,
      dateOfBirth: form.dateOfBirth,
      email: t("email").toLowerCase(),
      phoneNumber: t("phoneNumber"),
      address: t("address"),
      city: t("city"),
      state: t("state"),
      country: t("country"),
      highestQualification: form.highestQualification,
      institutionAttended: t("institutionAttended"),
      graduationYear: Number(form.graduationYear),
      programAppliedFor: PROGRAMS.find((p) => p.id === form.programAppliedFor)?.name || form.programAppliedFor,
      intakeYear: Number(form.intakeYear),
    };
    try {
      const { data } = await api.post("/applicant/apply", payload);
      setResult({ email: payload.email, emailSent: data.emailSent !== false });
      window.scrollTo({ top: 0 });
    } catch (err) {
      const msg = errorMessage(err, "Could not submit your application. Check your connection and try again.");
      if (err?.response?.status === 409) {
        setErrors((e) => ({ ...e, email: `${msg} Use a different email address, or contact the admissions office if this is your application.` }));
        setStep(1);
      } else if (err?.response?.status === 429) {
        setFormError("Too many attempts from this connection. Wait a few minutes, then submit again.");
      } else {
        setFormError(msg);
      }
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (step < STEPS.length) next();
    else submit();
  };

  const err = (n) => errors[n] || undefined;
  const text = (name, label, props = {}) => (
    <Field label={label} error={err(name)} required={props.required !== false} hint={props.hint} className={props.className}>
      {(id) => (
        <Input
          id={id}
          name={name}
          type={props.type || "text"}
          value={form[name]}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={props.autoComplete}
          inputMode={props.inputMode}
          max={props.max}
          min={props.min}
          maxLength={props.maxLength}
          aria-invalid={errors[name] ? "true" : undefined}
        />
      )}
    </Field>
  );

  if (result) {
    return (
      <div className="portal min-h-screen bg-canvas text-ink">
        <Header />
        <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-0"><SubmittedScreen {...result} /></main>
      </div>
    );
  }

  const review = [
    { title: "Personal details", step: 1, rows: [
      ["Name", `${form.firstName} ${form.lastName}`.trim()],
      ["Email", form.email],
      ["Phone", form.phoneNumber],
      ["Date of birth", form.dateOfBirth],
      ["Gender", GENDERS.find((g) => g.value === form.gender)?.label],
      ["Address", [form.address, form.city, form.state, form.country].map((x) => x.trim()).filter(Boolean).join(", ")],
    ] },
    { title: "Education", step: 2, rows: [
      ["Highest qualification", form.highestQualification],
      ["Institution", form.institutionAttended],
      ["Graduation year", form.graduationYear],
    ] },
    { title: "Program", step: 3, rows: [
      ["Program", PROGRAMS.find((p) => p.id === form.programAppliedFor)?.name],
      ["Start year", form.intakeYear],
    ] },
  ];

  return (
    <div className="portal min-h-screen bg-canvas text-ink">
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-0">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Apply to the nursing academy</h1>
          <p className="mt-1 text-sm text-muted">Four short steps. Fields marked * are required. We email you a link to verify your address once you submit.</p>
        </div>

        <Progress step={step} />

        <form ref={formRef} onSubmit={onSubmit} noValidate className="rounded-xl border border-line bg-surface p-5 sm:p-8">
          <h2 ref={headingRef} tabIndex={-1} className="mb-5 text-lg font-semibold focus:outline-none">{STEPS[step - 1].title}</h2>

          {formError && (
            <div role="alert" className="mb-5 flex items-start gap-2 rounded-lg bg-bad-soft p-3 text-sm text-bad">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{formError}</span>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {text("firstName", "First name", { autoComplete: "given-name", maxLength: 80 })}
              {text("lastName", "Last name", { autoComplete: "family-name", maxLength: 80 })}
              {text("email", "Email address", { type: "email", autoComplete: "email", className: "sm:col-span-2", hint: "We send your verification link and decision here." })}
              {text("phoneNumber", "Phone number", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 30 })}
              {text("dateOfBirth", "Date of birth", { type: "date", autoComplete: "bday", max: todayISO(), min: "1900-01-01" })}
              <Field label="Gender" error={err("gender")} required>
                {(id) => (
                  <Select id={id} name="gender" value={form.gender} onChange={onChange} aria-invalid={errors.gender ? "true" : undefined}>
                    <option value="">Select</option>
                    {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                  </Select>
                )}
              </Field>
              {text("address", "Street address", { autoComplete: "street-address", className: "sm:col-span-2", maxLength: 120 })}
              {text("city", "City", { required: false, autoComplete: "address-level2", maxLength: 120 })}
              {text("state", "State or province", { required: false, autoComplete: "address-level1", maxLength: 120 })}
              {text("country", "Country", { required: false, autoComplete: "country-name", maxLength: 120 })}
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Highest qualification" error={err("highestQualification")} required className="sm:col-span-2">
                {(id) => (
                  <Select id={id} name="highestQualification" value={form.highestQualification} onChange={onChange} aria-invalid={errors.highestQualification ? "true" : undefined}>
                    <option value="">Select</option>
                    {QUALIFICATIONS.map((q) => <option key={q} value={q}>{q}</option>)}
                  </Select>
                )}
              </Field>
              {text("institutionAttended", "Institution attended", { maxLength: 160 })}
              {text("graduationYear", "Graduation year", { inputMode: "numeric", maxLength: 4, hint: "Four digits, for example 2022." })}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Program <span className="text-bad">*</span></legend>
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
                  {PROGRAMS.map((p) => {
                    const on = form.programAppliedFor === p.id;
                    return (
                      <label
                        key={p.id}
                        className={cx(
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-sm transition-colors focus-within:ring-2 focus-within:ring-brand",
                          on ? "border-brand bg-brand-soft" : "border-line bg-surface hover:bg-sunken",
                        )}
                      >
                        <input
                          type="radio"
                          name="programAppliedFor"
                          value={p.id}
                          checked={on}
                          onChange={onChange}
                          className="mt-0.5 h-4 w-4 accent-[rgb(var(--c-brand))]"
                        />
                        <span>
                          <span className="block font-medium text-ink">{p.name}</span>
                          <span className="block text-xs text-muted">{p.duration}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.programAppliedFor && <p className="mt-1.5 text-xs text-bad">{errors.programAppliedFor}</p>}
              </fieldset>
              <Field label="Start year" error={err("intakeYear")} required className="sm:max-w-xs">
                {(id) => (
                  <Select id={id} name="intakeYear" value={form.intakeYear} onChange={onChange} aria-invalid={errors.intakeYear ? "true" : undefined}>
                    <option value="">Select</option>
                    {INTAKES.map((y) => <option key={y} value={y}>{y}</option>)}
                  </Select>
                )}
              </Field>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <p className="text-sm text-muted">Check your details. Select Edit to change anything before you submit.</p>
              {review.map((sec) => (
                <section key={sec.title} className="rounded-lg border border-line">
                  <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
                    <h3 className="text-sm font-semibold">{sec.title}</h3>
                    <button type="button" onClick={() => setStep(sec.step)} className="rounded text-sm font-medium text-brand-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                      Edit
                    </button>
                  </header>
                  <dl className="grid gap-x-6 gap-y-3 p-4 text-sm sm:grid-cols-2">
                    {sec.rows.map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-xs text-muted">{k}</dt>
                        <dd className="mt-0.5 break-words font-medium text-ink">{v || "Not provided"}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
              <div>
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    name="agreeTerms"
                    checked={form.agreeTerms}
                    onChange={onChange}
                    aria-invalid={errors.agreeTerms ? "true" : undefined}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--c-brand))]"
                  />
                  <span className="text-ink">
                    I confirm that the information I have given is accurate and complete. I understand that false information can lead to my application being rejected or my admission withdrawn.
                  </span>
                </label>
                {errors.agreeTerms && <p className="mt-1.5 text-xs text-bad">{errors.agreeTerms}</p>}
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
            {step > 1 ? (
              <Button type="button" icon={ArrowLeft} onClick={back} disabled={submitting}>Back</Button>
            ) : (
              <span />
            )}
            {step < STEPS.length ? (
              <Button type="submit" variant="primary">Continue <ArrowRight size={16} /></Button>
            ) : (
              <Button type="submit" variant="primary" icon={Send} loading={submitting}>{submitting ? "Submitting" : "Submit application"}</Button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
};

export default ApplicationSection;
