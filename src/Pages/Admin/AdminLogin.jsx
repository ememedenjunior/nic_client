import { useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff, LogIn, ShieldCheck } from "lucide-react";
import Cookies from "js-cookie";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../../utils/api";
import { Button, Field, Input } from "../../components/ui";

// Where each staff role lands after signing in
const homeFor = (role) => {
  if (role === "AdmissionOfficer") return "/academy/admin/admission";
  if (role === "RegistrarOfficer") return "/academy/admin/registrar";
  return "/academy/admin/hr";
};

const Login = () => {
  const [formData, setFormData] = useState({ adminId: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const navigate = useNavigate();
  const token = Cookies.get("token");

  useEffect(() => {
    if (token) navigate("/academy/admin/admission");
  }, [token, navigate]);

  const validateForm = () => {
    const next = {};
    if (!formData.adminId.trim()) next.adminId = "Enter your admin ID.";
    if (!formData.password) next.password = "Enter your password.";
    else if (formData.password.length < 6) next.password = "Passwords are at least 6 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setLoginError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading || !validateForm()) return;

    setIsLoading(true);
    setLoginError("");
    try {
      const response = await api.post("/admin/login", {
        adminId: formData.adminId.trim(),
        password: formData.password,
      });
      if (response.status === 200) {
        Cookies.set("token", response.data.token, {
          expires: 7,
          secure: window.location.protocol === "https:",
          sameSite: "Strict",
        });
        Cookies.set("data", JSON.stringify(response.data.admin), { expires: 7 });
        navigate(homeFor(response.data.admin.role));
      } else {
        setLoginError(response.data?.message || "Invalid admin ID or password.");
      }
    } catch (error) {
      setLoginError(errorMessage(error, "Could not sign in. Check your admin ID and password, then try again."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="portal flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white"><ShieldCheck size={22} /></span>
          <div>
            <p className="text-sm font-semibold leading-tight">Nic Maurice Nursing Academy</p>
            <p className="text-xs text-muted">Staff sign-in</p>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Use the admin ID and password issued to you by the academy.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {loginError && (
              <div role="alert" className="flex items-start gap-2 rounded-lg bg-bad-soft p-3 text-sm text-bad">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{loginError}</span>
              </div>
            )}

            <Field label="Admin ID" error={errors.adminId} required>
              {(id) => (
                <Input
                  id={id}
                  name="adminId"
                  autoComplete="username"
                  autoFocus
                  value={formData.adminId}
                  onChange={handleChange}
                  disabled={isLoading}
                  aria-invalid={errors.adminId ? "true" : undefined}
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

            <Button type="submit" variant="primary" icon={LogIn} loading={isLoading} className="w-full">
              {isLoading ? "Signing in" : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
            Forgotten your password? Ask a super administrator to issue a new one.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
