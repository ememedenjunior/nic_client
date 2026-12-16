import { useMemo, useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { Async, Avatar, Button, Card, DataTable, EmptyState, Select, SearchInput, StatusChip, fmt, useDebounced } from "../../../components/ui";
import { SORTS, STATUSES, TYPES, departmentsOf, fullName, staffId, statusLabel, typeLabel } from "./shared";

export default function Directory({ res, staff, onOpen, onAdd }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [dept, setDept] = useState("all");
  const [sort, setSort] = useState("name");
  const query = useDebounced(q).trim().toLowerCase();
  const departments = useMemo(() => departmentsOf(staff), [staff]);

  const rows = useMemo(
    () =>
      staff
        .filter((s) => (type === "all" || s.employeeType === type) && (status === "all" || s.status === status) && (dept === "all" || s.department === dept))
        .filter((s) => !query || [fullName(s), s.email, s.position, s.department, s.phoneNumber].some((v) => String(v || "").toLowerCase().includes(query)))
        .sort(SORTS[sort].fn),
    [staff, type, status, dept, sort, query],
  );
  const filtered = q || type !== "all" || status !== "all" || dept !== "all";
  const clear = () => {
    setQ("");
    setType("all");
    setStatus("all");
    setDept("all");
  };

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar name={fullName(r)} size={32} />
          <div className="min-w-0">
            <p className="truncate font-medium">{fullName(r)}</p>
            <p className="truncate text-xs text-muted">{r.email}</p>
          </div>
        </div>
      ),
    },
    { key: "position", header: "Position" },
    { key: "department", header: "Department" },
    { key: "employeeType", header: "Type", render: (r) => typeLabel(r.employeeType) },
    { key: "hireDate", header: "Hired", render: (r) => fmt.date(r.hireDate) },
    { key: "status", header: "Status", render: (r) => <StatusChip status={r.status} label={statusLabel(r.status)} /> },
  ];

  return (
    <Card flush>
      <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto]">
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or position" className="sm:col-span-2 lg:col-span-1" />
        <Select aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">All types</option>
          {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </Select>
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          {STATUSES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </Select>
        <Select aria-label="Filter by department" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="all">All departments</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </Select>
        <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
      </div>
      <Async
        res={res}
        skeletonRows={6}
        isEmpty={(d) => !d.length}
        empty={<EmptyState icon={Users} title="No employees yet" body="Add the first employee to start the directory." action={<Button variant="primary" icon={UserPlus} onClick={onAdd}>Add employee</Button>} />}
      >
        {() => (
          <>
            <p className="px-5 py-2 text-xs text-muted" aria-live="polite">
              {rows.length} of {staff.length} employees{filtered ? " match your filters" : ""}
            </p>
            <DataTable
              columns={columns}
              rows={rows}
              rowKey="_id"
              onRowClick={(r) => onOpen(staffId(r))}
              empty={<EmptyState title="No employees match" body="Try a different search or clear the filters." action={<Button onClick={clear}>Clear filters</Button>} />}
            />
          </>
        )}
      </Async>
    </Card>
  );
}
