import { useMemo } from "react";
import { UserPlus } from "lucide-react";
import { Async, Button, Card, DataTable, EmptyState, StatStrip, StatusChip, fmt } from "../../../components/ui";
import { SORTS, fullName, staffId, statusLabel, tally, typeLabel } from "./shared";

function Bars({ rows, total }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-ink">{r.name}</span>
            <span className="shrink-0 tabular-nums text-muted">{r.count} <span className="text-xs">({total ? Math.round((r.count / total) * 100) : 0}%)</span></span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sunken" role="img" aria-label={`${r.name}: ${r.count} of ${total}`}>
            <div className="h-full rounded-full bg-brand" style={{ width: `${total ? (r.count / total) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Overview({ res, staff, onOpen, onAdd, onDirectory }) {
  const s = useMemo(() => {
    const current = staff.filter((x) => x.status !== "terminated");
    const count = (st) => staff.filter((x) => x.status === st).length;
    return {
      current: current.length,
      active: count("active"),
      teaching: current.filter((x) => x.employeeType === "teaching").length,
      leave: count("on-leave"),
      probation: count("probation"),
      terminated: count("terminated"),
      byDept: tally(current, (x) => x.department),
      byStatus: tally(staff, (x) => statusLabel(x.status)),
      recent: [...staff].sort(SORTS.newest.fn).slice(0, 6),
    };
  }, [staff]);

  const loading = res.loading && res.data === null;
  const items = [
    { label: "Headcount", value: s.current, hint: `${s.terminated} terminated not counted` },
    { label: "Active", value: s.active },
    { label: "Teaching staff", value: s.teaching, hint: `${s.current - s.teaching} non-teaching` },
    { label: "On leave or probation", value: s.leave + s.probation, hint: `${s.leave} on leave, ${s.probation} on probation`, tone: "warn" },
  ];

  const cols = [
    { key: "name", header: "Name", render: (r) => <span className="font-medium">{fullName(r)}</span> },
    { key: "department", header: "Department" },
    { key: "employeeType", header: "Type", render: (r) => typeLabel(r.employeeType) },
    { key: "hireDate", header: "Hired", render: (r) => fmt.date(r.hireDate) },
    { key: "status", header: "Status", render: (r) => <StatusChip status={r.status} label={statusLabel(r.status)} /> },
  ];

  return (
    <>
      <StatStrip items={items} loading={loading} />
      <Async
        res={res}
        isEmpty={(d) => !d.length}
        empty={<Card><EmptyState title="No employees yet" body="Add the first employee to start the staff directory." action={<Button variant="primary" icon={UserPlus} onClick={onAdd}>Add employee</Button>} /></Card>}
      >
        {() => (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="By department" description="Current staff, excluding terminated">
                {s.byDept.length ? <Bars rows={s.byDept} total={s.current} /> : <p className="text-sm text-muted">No current staff.</p>}
              </Card>
              <Card title="By status" description="All employees on record">
                <Bars rows={s.byStatus} total={staff.length} />
              </Card>
            </div>
            <Card
              title="Recent hires"
              description="Latest hire dates on record"
              flush
              action={<Button size="sm" variant="ghost" onClick={onDirectory}>View directory</Button>}
            >
              <DataTable columns={cols} rows={s.recent} rowKey="_id" onRowClick={(r) => onOpen(staffId(r))} />
            </Card>
          </>
        )}
      </Async>
    </>
  );
}
