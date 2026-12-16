import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { AlertCircle, ArrowLeft, Eye, EyeOff, LogIn } from "lucide-react";
import api, { errorMessage } from "../../utils/api";
import { Button, Field, Input } from "../ui";

// Faculty sign-in. Stores the cookies the portal reads: token, teacherData, userRole.
const TeacherLoginPage = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const token = Cookies.get("token");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (loginError) setLoginError("");
  };

  useEffect(() => {
    if (token) navigate("/academy/teacher/portal");
  }, [token, navigate]);

  const validateForm = () => {
    const next = {};
    if (!formData.email) next.email = "Enter your faculty email address.";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) next.email = "That does not look like an email address.";
    if (!formData.password) next.password = "Enter your password.";
    else if (formData.password.length < 6) next.password = "Passwords have at least 6 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    setLoginError("");
    try {
      const response = await api.post("/staff/login", { email: formData.email, password: formData.password });
      const data = response.data;
      if (response.status === 200) {
        const expires = rememberMe ? 7 : 1;
        Cookies.set("token", data.token, { expires, sameSite: "Strict", secure: window.location.protocol === "https:" });
        Cookies.set("teacherData", JSON.stringify(data.teacher), { expires });
        Cookies.set("userRole", "teacher", { expires });
        navigate("/academy/teacher/portal");
      }
    } catch (error) {
      setLoginError(errorMessage(error, "Invalid email or password"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="portal flex min-h-screen flex-col bg-canvas text-ink">
      <header className="px-4 py-5 sm:px-8">
        <Link to="/academy" className="inline-flex items-center gap-2 rounded-lg text-sm text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <ArrowLeft size={16} /> Back to the website
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-md">
          <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">Faculty sign in</h1>
            <p className="mt-1 text-sm text-muted">Use the email address and password issued by the HR office.</p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Field label="Faculty email" error={errors.email}>
                {(id) => (
                  <Input
                    id={id}
                    type="email"
                    name="email"
                    autoComplete="username"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isLoading}
                    aria-invalid={!!errors.email}
                  />
                )}
              </Field>
              <Field label="Password" error={errors.password}>
                {(id) => (
                  <div className="relative">
                    <Input
                      id={id}
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      value={formData.password}
                      onChange={handleChange}
                      disabled={isLoading}
                      aria-invalid={!!errors.password}
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:bg-sunken hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                )}
              </Field>

              {loginError && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-bad/40 bg-bad-soft p-3 text-sm text-bad">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={() => setRememberMe((v) => !v)}
                  disabled={isLoading}
                  className="h-4 w-4 rounded border-line accent-[rgb(var(--c-brand))]"
                />
                Keep me signed in on this device for 7 days
              </label>

              <Button type="submit" variant="primary" loading={isLoading} icon={LogIn} className="w-full">
                {isLoading ? "Signing in" : "Sign in"}
              </Button>
            </form>

            <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
              Forgot your password? Contact the HR office and they will issue a new one.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TeacherLoginPage;
