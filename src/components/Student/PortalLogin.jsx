import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { AlertCircle, Eye, EyeOff, GraduationCap, Info, KeyRound, LogIn } from "lucide-react";
import api, { errorMessage } from "../../utils/api";
import { Button, Field, Input } from "../ui";

// Student sign-in. A student created by admissions has a temporary password
// (mustChangePassword); the portal opens a password-change dialog straight away.
const readStudent = () => {
  try {
    return JSON.parse(Cookies.get("data") || "null");
  } catch {
    return null;
  }
};

const LoginPage = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [notice, setNotice] = useState("");
  const [formData, setFormData] = useState({ studentId: "", password: "" });
  const [errors, setErrors] = useState({});

  // Already signed in as a student: go to the portal (never to an admin page)
  useEffect(() => {
    if (Cookies.get("token") && readStudent()?.studentId) navigate("/academy/portal", { replace: true });
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (loginError) setLoginError("");
    if (notice) setNotice("");
  };

  const validateForm = () => {
    const next = {};
    if (!formData.studentId.trim()) next.studentId = "Enter your student ID.";
    if (!formData.password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading || !validateForm()) return;
    setIsLoading(true);
    setLoginError("");
    try {
      const { data, status } = await api.post("/student/login", {
        studentId: formData.studentId.trim(),
        password: formData.password,
      });
      if (status === 200 && data.token) {
        const expires = rememberMe ? 7 : 1;
        const opts = { expires, sameSite: "Strict", secure: window.location.protocol === "https:" };
        Cookies.set("token", data.token, opts);
        Cookies.set("data", JSON.stringify(data.student), { expires });
        // A temporary password opens the "choose a new password" dialog in the portal
        navigate("/academy/portal", { state: { mustChangePassword: !!data.student?.mustChangePassword } });
      } else {
        setLoginError("Sign-in did not complete. Try again.");
      }
    } catch (error) {
      setLoginError(errorMessage(error, "Could not sign in. Check your student ID and password."));
    } finally {
      setIsLoading(false);
    }
  };

  // There is no self-service reset yet: the registrar issues a new password
  const handleForgotPassword = () => {
    setLoginError("");
    setNotice("To reset your password, contact the registrar's office. They can issue a new temporary password.");
  };

  return (
    <div className="portal min-h-screen bg-canvas text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-8">
        <Link to="/academy" className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white"><GraduationCap size={20} /></span>
          <span>
            <span className="block text-sm font-semibold leading-tight">Nic Maurice Nursing Academy</span>
            <span className="block text-xs text-muted">Student portal</span>
          </span>
        </Link>
        <Link to="/academy/enroll" className="text-sm font-medium text-brand-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          Apply for admission
        </Link>
      </header>

      <main className="mx-auto flex max-w-5xl justify-center px-4 pb-16 pt-6 sm:px-8 sm:pt-12">
        <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight">Sign in to the student portal</h1>
          <p className="mt-1 text-sm text-muted">
            Use the student ID and temporary password from your admission email. You will be asked to choose a new password the first time you sign in.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {loginError && (
              <div role="alert" className="flex items-start gap-2 rounded-lg bg-bad-soft p-3 text-sm text-bad">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{loginError}</span>
              </div>
            )}
            {notice && (
              <div role="status" className="flex items-start gap-2 rounded-lg bg-info-soft p-3 text-sm text-info">
                <Info size={16} className="mt-0.5 shrink-0" /> <span>{notice}</span>
              </div>
            )}

            <Field label="Student ID" error={errors.studentId} required>
              {(id) => (
                <Input
                  id={id}
                  name="studentId"
                  autoComplete="username"
                  autoFocus
                  value={formData.studentId}
                  onChange={handleChange}
                  disabled={isLoading}
                  aria-invalid={errors.studentId ? "true" : undefined}
                />
              )}
            </Field>

            <Field label="Password" error={errors.password} required>
              {(id) => (
                <div className="relative">
                  <Input
                    id={id}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="pr-10"
                    aria-invalid={errors.password ? "true" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              )}
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading}
                  className="h-4 w-4 rounded border-line accent-[rgb(var(--c-brand))]"
                />
                Keep me signed in for 7 days
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <KeyRound size={14} /> Forgot password
              </button>
            </div>

            <Button type="submit" variant="primary" icon={LogIn} loading={isLoading} className="w-full">
              {isLoading ? "Signing in" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
            No student ID yet?{" "}
            <Link to="/academy/enroll" className="font-medium text-brand-strong hover:underline">Apply for admission</Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
