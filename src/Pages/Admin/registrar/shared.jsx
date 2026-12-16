import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, Modal, cx, useToast } from "../../../components/ui";

export function CapacityBar({ enrolled = 0, capacity = 0, showText = true }) {
  const pct = capacity > 0 ? Math.min(100, Math.round((enrolled / capacity) * 100)) : 0;
  const tone = pct >= 100 ? "bg-bad" : pct >= 85 ? "bg-warn" : "bg-brand";
  return (
    <div className="flex min-w-[120px] items-center gap-3">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={enrolled}
        aria-label={`${enrolled} of ${capacity} seats filled`}
        className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"
      >
        <div className={cx("h-full rounded-full", tone)} style={{ width: `${pct}%` }} />
      </div>
      {showText && <span className="w-16 text-right text-xs tabular-nums text-muted">{enrolled} / {capacity}</span>}
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not copy. Select the password and copy it by hand.", "error");
    }
  };
  return (
    <Button size="sm" icon={copied ? Check : Copy} onClick={copy}>
      {copied ? "Copied" : label}
    </Button>
  );
}

// Shown once, only when the welcome email could not be sent.
export function CredentialsModal({ creds, onClose, dark }) {
  return (
    <Modal
      open={!!creds}
      onClose={onClose}
      dark={dark}
      size="sm"
      title="Give these login details to the student"
      footer={<Button variant="primary" onClick={onClose}>I have saved it</Button>}
    >
      {creds && (
        <div className="space-y-4 text-sm">
          <p className="rounded-lg bg-warn-soft p-3 text-warn">
            The email could not be sent. This temporary password is shown only once, so copy it now and pass it to the student.
          </p>
          <dl className="space-y-3">
            <div>
              <dt className="text-muted">Student</dt>
              <dd className="font-medium text-ink">{creds.name} ({creds.studentId})</dd>
            </div>
            <div>
              <dt className="text-muted">Temporary password</dt>
              <dd className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-line bg-sunken px-3 py-2">
                <code className="break-all font-mono text-base text-ink">{creds.tempPassword}</code>
                <CopyButton value={creds.tempPassword} />
              </dd>
            </div>
          </dl>
          <p className="text-muted">The student must change it the first time they sign in.</p>
        </div>
      )}
    </Modal>
  );
}
