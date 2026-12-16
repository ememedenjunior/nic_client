import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api from "../../utils/api";
import useResource, { useAction } from "../../hooks/useResource";
import { Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, Skeleton, StatStrip, StatusChip, fmt, useToast } from "../ui";

const EMPTY = { item: "", amount: "", dueDate: "" };

// Registrar tool: add charges to a student's account and record payments.
// Renders as a panel so it can sit inside a drawer tab.
export default function StudentFees({ student }) {
  const studentId = student.studentId;
  const toast = useToast();
  const res = useResource("/academics/fees", { params: { studentId } });
  const [run, busy] = useAction(toast);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [pay, setPay] = useState({});
  const [payErr, setPayErr] = useState({});
  const [removing, setRemoving] = useState(null);

  const data = res.data;
  const fees = data?.fees || [];

  const addCharge = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.item.trim()) next.item = "Enter what the charge is for";
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) next.amount = "Enter an amount above 0";
    setErrors(next);
    if (Object.keys(next).length) return;
    const ok = await run(
      () => api.post("/academics/fees", { studentId, item: form.item.trim(), amount, dueDate: form.dueDate || undefined }),
      "Charge added",
    );
    if (ok) {
      setForm(EMPTY);
      res.refresh();
    }
  };

  const record = async (f) => {
    const amount = Number(pay[f._id]);
    if (!pay[f._id] || !Number.isFinite(amount) || amount <= 0) {
      setPayErr((p) => ({ ...p, [f._id]: "Enter an amount above 0" }));
      return;
    }
    if (amount > f.balance) {
      setPayErr((p) => ({ ...p, [f._id]: `The balance is only ${fmt.money(f.balance)}` }));
      return;
    }
    setPayErr((p) => ({ ...p, [f._id]: "" }));
    const ok = await run(() => api.post(`/academics/fees/${f._id}/payments`, { amount }), "Payment recorded");
    if (ok) {
      setPay((p) => ({ ...p, [f._id]: "" }));
      res.refresh();
    }
  };

  const remove = async () => {
    const ok = await run(() => api.delete(`/academics/fees/${removing._id}`), "Charge deleted");
    if (ok) {
      setRemoving(null);
      res.refresh();
    }
  };

  if (res.loading && !data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }
  if (res.error && !data) return <ErrorState message={res.error} onRetry={res.reload} />;

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: "Charged", value: fmt.money(data?.total) },
          { label: "Paid", value: fmt.money(data?.paid) },
          { label: "Balance", value: fmt.money(data?.balance), hint: data?.nextDue ? `Next due ${fmt.date(data.nextDue)}` : undefined },
          { label: "Charges", value: fees.length },
        ]}
      />

      <section aria-label="Charges">
        <h3 className="mb-2 text-sm font-semibold text-ink">Charges</h3>
        {!fees.length ? (
          <div className="rounded-lg border border-line">
            <EmptyState title="No charges yet" body="Add a charge below to start this student's account." />
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {fees.map((f) => (
              <li key={f._id} className="space-y-2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-ink">{f.item}</p>
                    <p className="text-xs text-muted">{f.dueDate ? `Due ${fmt.date(f.dueDate)}` : "No due date"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm tabular-nums text-ink">{fmt.money(f.paid)} of {fmt.money(f.amount)}</span>
                    {f.balance > 0 ? <StatusChip status="pending" label="Owing" /> : <StatusChip status="approved" label="Paid" />}
                  </div>
                </div>
                {f.balance > 0 && (
                  <div className="flex flex-wrap items-start gap-2">
                    <Field error={payErr[f._id]} className="min-w-[180px] flex-1">
                      {(id) => (
                        <Input
                          id={id}
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          aria-label={`Payment for ${f.item}`}
                          placeholder={`Payment, up to ${fmt.money(f.balance)}`}
                          value={pay[f._id] || ""}
                          onChange={(e) => setPay({ ...pay, [f._id]: e.target.value })}
                        />
                      )}
                    </Field>
                    <Button variant="success" disabled={busy} onClick={() => record(f)}>Record payment</Button>
                  </div>
                )}
                {f.paid === 0 && (
                  <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => setRemoving(f)}>
                    Delete charge
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={addCharge} noValidate aria-label="Add a charge" className="space-y-3 rounded-lg border border-line bg-sunken/40 p-4">
        <h3 className="text-sm font-semibold text-ink">Add a charge</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Charge for" required error={errors.item}>
            {(id) => <Input id={id} value={form.item} maxLength={120} placeholder="Tuition" onChange={(e) => setForm({ ...form, item: e.target.value })} />}
          </Field>
          <Field label="Amount" required error={errors.amount}>
            {(id) => <Input id={id} type="number" min="0" step="any" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />}
          </Field>
          <Field label="Due date" hint="Optional" className="sm:col-span-2">
            {(id) => <Input id={id} type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />}
          </Field>
        </div>
        <Button type="submit" variant="primary" icon={Plus} loading={busy}>Add charge</Button>
      </form>

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Delete this charge?"
        body={removing ? `"${removing.item}" (${fmt.money(removing.amount)}) will be removed from the account. This cannot be undone.` : ""}
        confirmLabel="Delete charge"
        onConfirm={remove}
      />
    </div>
  );
}
