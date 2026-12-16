import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, Modal } from "../../../components/ui";

// Shown once when the server could not email a new lecturer's login, so HR can
// hand the temporary password over directly.
export default function CredentialsModal({ creds, onClose, dark }) {
  const [copied, setCopied] = useState(false);
  if (!creds) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Email: ${creds.email}\nTemporary password: ${creds.password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Modal
      open
      dark={dark}
      size="sm"
      title="Login details not emailed"
      description={`The email to ${creds.name} could not be sent. Share these details with them directly.`}
      onClose={onClose}
      footer={
        <>
          <Button icon={copied ? Check : Copy} onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </>
      }
    >
      <dl className="space-y-3 text-sm">
        <div><dt className="text-muted">Email</dt><dd className="font-medium">{creds.email}</dd></div>
        <div><dt className="text-muted">Temporary password</dt><dd className="font-mono text-base font-semibold">{creds.password}</dd></div>
      </dl>
      <p className="mt-4 text-sm text-warn">This password is shown only once. Copy it before you close this window.</p>
    </Modal>
  );
}
