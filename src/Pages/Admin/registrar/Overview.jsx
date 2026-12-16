import { useMemo } from "react";
import { Check, X } from "lucide-react";
import { Avatar, Button, Card, Chip, EmptyState, ErrorState, StatStrip, Skeleton, fmt } from "../../../components/ui";
import { CapacityBar } from "./shared";
import { fullName, idOf } from "./helpers";

const ROWS = 6;

export default function Overview({ res, students, courses, enrollments, busy, onDecide, onGo, onOpenStudent }) {
  const loading = res.loading && res.data === null;
  const d = useMemo(() => {
    const pending = enrollments.filter((e) => e.status === "pending");
    const seats = courses.reduce((s, c) => s + (c.enrolledCount || 0), 0);
    const cap = courses.reduce((s, c) => s + (c.capacity || 0), 0);
    const byId = new Map(courses.map((c) => [idOf(c), c]));
    const nearly = courses
      .filter((c) => c.capacity > 0)
      .map((c) => ({ ...c, ratio: c.enrolledCount / c.capacity }))
      .sort((a, b) => b.ratio - a.ratio)
      .slice(0, 5);
    const recent = [...students].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, ROWS);
    return {
      pending,
      seats,
      cap,
      byId,
      nearly,
      recent,
      active: students.filter((s) => s.status !== "inactive").length,
      pct: cap ? Math.round((seats / cap) * 100) : 0,
    };
  }, [students, courses, enrollments]);

  if (res.error && res.data === null) return <Card><ErrorState message={res.error} onRetry={res.reload} /></Card>;

  const full = (e) => {
    const c = d.byId.get(e.courseId);
    return !!c && c.capacity > 0 && c.enrolledCount >= c.capacity;
  };

  return (
    <>
      <StatStrip
        loading={loading}
        items={[
          { label: "Students", value: fmt.number(students.length), hint: `${fmt.number(d.active)} active` },
          { label: "Active courses", value: fmt.number(courses.length) },
          { label: "Pending requests", value: d.pending.length, tone: "warn", hint: d.pending.length ? "Waiting for a decision" : "Nothing waiting" },
          { label: "Seats filled", value: `${fmt.number(d.seats)} / ${fmt.number(d.cap)}`, hint: d.cap ? `${d.pct}% of capacity` : "No capacity set" },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          flush
          title="Needs attention"
          description="Registration requests waiting for a decision"
          action={d.pending.length > ROWS ? <Button size="sm" onClick={() => onGo("registrations")}>View all {d.pending.length}</Button> : null}
        >
          {loading ? (
            <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : !d.pending.length ? (
            <EmptyState title="No pending requests" body="You are all caught up. New requests will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {d.pending.slice(0, ROWS).map((r) => (
                <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{r.student}</p>
                    <p className="truncate text-xs text-muted">
                      {r.code} {r.name} · {fmt.ago(r.registrationDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {full(r) && <Chip tone="danger">Course full</Chip>}
                    <Button size="sm" variant="success" icon={Check} disabled={busy || full(r)} aria-label={`Approve ${r.student} for ${r.code}`} onClick={() => onDecide([r], "approved")}>Approve</Button>
                    <Button size="sm" icon={X} disabled={busy} aria-label={`Reject ${r.student} for ${r.code}`} onClick={() => onDecide([r], "rejected")}>Reject</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card flush title="Closest to capacity" description="Courses with the fewest seats left">
          {loading ? (
            <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : !d.nearly.length ? (
            <EmptyState title="No courses yet" body="Add a course to see how full it is." action={<Button onClick={() => onGo("courses")}>Go to courses</Button>} />
          ) : (
            <ul className="divide-y divide-line">
              {d.nearly.map((c) => (
                <li key={idOf(c)} className="space-y-1.5 px-5 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-medium text-ink">{c.code} <span className="font-normal text-muted">{c.title}</span></p>
                    <span className="text-xs text-muted">{Math.max(0, c.capacity - c.enrolledCount)} left</span>
                  </div>
                  <CapacityBar enrolled={c.enrolledCount} capacity={c.capacity} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        flush
        title="Recently added students"
        action={<Button size="sm" onClick={() => onGo("students")}>All students</Button>}
      >
        {loading ? (
          <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : !d.recent.length ? (
          <EmptyState title="No students yet" body="Students you add will show up here." action={<Button onClick={() => onGo("students")}>Go to students</Button>} />
        ) : (
          <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-3">
            {d.recent.map((s) => (
              <li key={idOf(s)}>
                <button
                  onClick={() => onOpenStudent(idOf(s))}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-sunken/60 focus-visible:bg-sunken/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
                >
                  <Avatar name={fullName(s)} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{fullName(s)}</span>
                    <span className="block truncate text-xs text-muted">{s.studentId} · level {s.level} · {fmt.ago(s.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
