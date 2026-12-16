import { useState } from "react";
import { Button, Field, Input, Select } from "../../../components/ui";
import { EMAIL_RE, TYPES } from "./shared";

const blank = {
  firstName: "", lastName: "", email: "", phoneNumber: "", employeeType: "teaching", department: "", position: "",
  hireDate: "", highestDegree: "", specialization: "", emergencyContact: { name: "", relationship: "", phone: "" },
};

const fromStaff = (s) => ({
  ...blank,
  firstName: s.firstName || "",
  lastName: s.lastName || "",
  email: s.email || "",
  phoneNumber: s.phoneNumber || "",
  employeeType: s.employeeType || "non-teaching",
  department: s.department || "",
  position: s.position || "",
  hireDate: s.hireDate ? String(s.hireDate).slice(0, 10) : "",
  highestDegree: s.highestDegree || s.degree || "",
  specialization: s.specialization || "",
  emergencyContact: { ...blank.emergencyContact, ...(s.emergencyContact || {}) },
});

const validate = (f) => {
  const e = {};
  if (!f.firstName.trim()) e.firstName = "Enter a first name.";
  if (!f.lastName.trim()) e.lastName = "Enter a last name.";
  if (!f.email.trim()) e.email = "Enter an email address.";
  else if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address, for example name@example.com.";
  return e;
};

// Shared by "Add employee" and "Edit". `onSubmit` returns a promise so the form
// can block double submits.
export default function StaffForm({ staff, departments, busy, submitLabel, onSubmit, onCancel }) {
  const [f, setF] = useState(() => (staff ? fromStaff(staff) : blank));
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const setEc = (k) => (e) => setF((v) => ({ ...v, emergencyContact: { ...v.emergencyContact, [k]: e.target.value } }));
  const teaching = f.employeeType === "teaching";

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({ ...f, firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim() });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={busy}>
        <legend className="mb-3 text-sm font-semibold text-ink">Personal details</legend>
        <Field label="First name" required error={errors.firstName}>
          {(id) => <Input id={id} value={f.firstName} onChange={set("firstName")} autoComplete="off" aria-invalid={!!errors.firstName} />}
        </Field>
        <Field label="Last name" required error={errors.lastName}>
          {(id) => <Input id={id} value={f.lastName} onChange={set("lastName")} autoComplete="off" aria-invalid={!!errors.lastName} />}
        </Field>
        <Field label="Email" required error={errors.email} hint={!staff && teaching ? "Teaching staff receive their portal login at this address." : undefined}>
          {(id) => <Input id={id} type="email" value={f.email} onChange={set("email")} aria-invalid={!!errors.email} />}
        </Field>
        <Field label="Phone number">
          {(id) => <Input id={id} type="tel" value={f.phoneNumber} onChange={set("phoneNumber")} />}
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={busy}>
        <legend className="mb-3 text-sm font-semibold text-ink">Employment</legend>
        <Field label="Employee type">
          {(id) => (
            <Select id={id} value={f.employeeType} onChange={set("employeeType")}>
              {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Hire date">
          {(id) => <Input id={id} type="date" value={f.hireDate} onChange={set("hireDate")} />}
        </Field>
        <Field label="Department" hint={departments.length ? "Pick an existing department or type a new one." : undefined}>
          {(id) => (
            <>
              <Input id={id} list={`${id}-dept`} value={f.department} onChange={set("department")} />
              <datalist id={`${id}-dept`}>{departments.map((d) => <option key={d} value={d} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Position">
          {(id) => <Input id={id} value={f.position} onChange={set("position")} />}
        </Field>
        {teaching && (
          <>
            <Field label="Highest degree">
              {(id) => <Input id={id} value={f.highestDegree} onChange={set("highestDegree")} />}
            </Field>
            <Field label="Specialization">
              {(id) => <Input id={id} value={f.specialization} onChange={set("specialization")} />}
            </Field>
          </>
        )}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2" disabled={busy}>
        <legend className="mb-3 text-sm font-semibold text-ink">Emergency contact</legend>
        <Field label="Name">
          {(id) => <Input id={id} value={f.emergencyContact.name} onChange={setEc("name")} />}
        </Field>
        <Field label="Relationship">
          {(id) => <Input id={id} value={f.emergencyContact.relationship} onChange={setEc("relationship")} />}
        </Field>
        <Field label="Phone" className="sm:col-span-2">
          {(id) => <Input id={id} type="tel" value={f.emergencyContact.phone} onChange={setEc("phone")} />}
        </Field>
      </fieldset>

      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="primary" loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}
