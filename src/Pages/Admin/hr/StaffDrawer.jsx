import { useState } from "react";
import { Pencil } from "lucide-react";
import { Avatar, Button, ConfirmDialog, Drawer, Field, StatusChip, Textarea, fmt } from "../../../components/ui";
import StaffForm from "./StaffForm";
import { STATUSES, fullName, statusLabel, typeLabel } from "./shared";

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-3 gap-3 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="col-span-2 break-words text-ink">{children || "–"}</dd>
    </div>
  );
}

// Full profile, edit form and status change for one employee.
export default function StaffDrawer({ staff, departments, busy, dark, onClose, onSave, onStatus }) {
  const [editing, setEditing] = useState(false);
  const [terminating, setTerminating] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  if (!staff) return null;
  const teaching = staff.employeeType === "teaching";
  const ec = staff.emergencyContact || {};
  const hasEc = ec.name || ec.relationship || ec.phone;

  const closeAll = () => {
    setEditing(false);
    setTerminating(false);
    setReason("");
    setReasonError("");
    onClose();
  };

  const applyStatus = async (next) => {
    if (next === staff.status) return;
    if (next === "terminated") {
      setTerminating(true);
      return;
    }
    await onStatus(staff, next, "");
  };

  const confirmTerminate = async () => {
    if (!reason.trim()) {
      setReasonError("Enter the reason for termination. It is kept on the employee's record.");
      return;
    }
    const ok = await onStatus(staff, "terminated", reason.trim());
    if (ok) {
      setTerminating(false);
      setReason("");
      setReasonError("");
    }
  };

  return (
    <>
      <Drawer
        open
        dark={dark}
        onClose={busy ? () => {} : closeAll}
        title={editing ? "Edit employee" : fullName(staff)}
        description={editing ? fullName(staff) : [staff.position, staff.department].filter(Boolean).join(", ")}
      >
        {editing ? (
          <StaffForm
            staff={staff}
            departments={departments}
            busy={busy}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSubmit={async (data) => {
              const ok = await onSave(staff, data);
              if (ok) setEditing(false);
            }}
          />
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={fullName(staff)} size={56} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip status={staff.status} label={statusLabel(staff.status)} />
                  <span className="text-sm text-muted">{typeLabel(staff.employeeType)}</span>
                </div>
                <p className="mt-1 truncate text-sm text-muted">{staff.email}</p>
              </div>
              <Button size="sm" icon={Pencil} onClick={() => setEditing(true)} disabled={busy}>Edit</Button>
            </div>

            <section aria-labelledby="hr-status">
              <h3 id="hr-status" className="mb-2 text-sm font-semibold text-ink">Employment status</h3>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Change status">
                {STATUSES.map((s) => (
                  <Button
                    key={s.id}
                    size="sm"
                    variant={s.id === staff.status ? "primary" : s.id === "terminated" ? "danger" : "secondary"}
                    aria-pressed={s.id === staff.status}
                    disabled={busy || s.id === staff.status}
                    onClick={() => applyStatus(s.id)}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
              {staff.status === "terminated" && staff.terminationReason && (
                <p className="mt-3 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">Termination reason: {staff.terminationReason}</p>
              )}
            </section>

            <section aria-labelledby="hr-details">
              <h3 id="hr-details" className="text-sm font-semibold text-ink">Details</h3>
              <dl className="divide-y divide-line">
                <Row label="Email">{staff.email}</Row>
                <Row label="Phone">{staff.phoneNumber}</Row>
                <Row label="Department">{staff.department}</Row>
                <Row label="Position">{staff.position}</Row>
                <Row label="Hire date">{staff.hireDate ? fmt.date(staff.hireDate) : ""}</Row>
                {teaching && <Row label="Highest degree">{staff.highestDegree || staff.degree}</Row>}
                {teaching && <Row label="Specialization">{staff.specialization}</Row>}
                {teaching && <Row label="Portal login">Uses the email above</Row>}
              </dl>
            </section>

            <section aria-labelledby="hr-ec">
              <h3 id="hr-ec" className="text-sm font-semibold text-ink">Emergency contact</h3>
              {hasEc ? (
                <dl className="divide-y divide-line">
                  <Row label="Name">{ec.name}</Row>
                  <Row label="Relationship">{ec.relationship}</Row>
                  <Row label="Phone">{ec.phone}</Row>
                </dl>
              ) : (
                <p className="mt-1 text-sm text-muted">None on record. Use Edit to add one.</p>
              )}
            </section>
          </div>
        )}
      </Drawer>
      <ConfirmDialog
        open={terminating}
        title={`Terminate ${fullName(staff)}?`}
        body={teaching ? "They will lose access to the faculty portal and any live class they are running will end." : "This marks the employee as terminated."}
        confirmLabel="Terminate"
        onClose={() => {
          setTerminating(false);
          setReasonError("");
        }}
        onConfirm={confirmTerminate}
      >
        <Field label="Reason" required error={reasonError} className="mt-4">
          {(id) => <Textarea id={id} value={reason} maxLength={500} onChange={(e) => { setReason(e.target.value); setReasonError(""); }} aria-invalid={!!reasonError} />}
        </Field>
      </ConfirmDialog>
    </>
  );
}
