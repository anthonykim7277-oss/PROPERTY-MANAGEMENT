import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { formatKESLabel, formatDate } from "@/lib/format";
import { Building2, Home, DoorOpen, Wallet, FileText, AlertTriangle, Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: async () => {
      const [propsRes, unitsRes, invRes, actRes] = await Promise.all([
        supabase.from("properties").select("id", { count: "exact", head: true }),
        supabase.from("units").select("id, status, rent_amount"),
        supabase.from("invoices").select("id, status, total, amount_paid, due_date"),
        supabase
          .from("activity_log")
          .select("id, action, description, created_at, entity_type")
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

      const units = unitsRes.data ?? [];
      const invoices = invRes.data ?? [];
      const occupied = units.filter((u) => u.status === "occupied").length;
      const vacant = units.filter((u) => u.status === "vacant").length;
      const monthlyRent = units
        .filter((u) => u.status === "occupied")
        .reduce((s, u) => s + Number(u.rent_amount || 0), 0);
      const pending = invoices.filter((i) => i.status === "unpaid").length;
      const overdue = invoices.filter((i) => i.status === "overdue").length;
      const outstanding = invoices
        .filter((i) => i.status !== "paid")
        .reduce((s, i) => s + (Number(i.total) - Number(i.amount_paid)), 0);

      return {
        properties: propsRes.count ?? 0,
        occupied,
        vacant,
        monthlyRent,
        pending,
        overdue,
        outstanding,
        activity: actRes.data ?? [],
      };
    },
  });

  const stats: { label: string; value: string; icon: LucideIcon; hint?: string }[] = [
    { label: "Properties", value: String(data?.properties ?? 0), icon: Building2 },
    { label: "Occupied Units", value: String(data?.occupied ?? 0), icon: Home },
    { label: "Vacant Units", value: String(data?.vacant ?? 0), icon: DoorOpen },
    { label: "Expected Monthly Rent", value: formatKESLabel(data?.monthlyRent), icon: Wallet },
    { label: "Pending Invoices", value: String(data?.pending ?? 0), icon: FileText },
    {
      label: "Overdue / Outstanding",
      value: `${data?.overdue ?? 0} · ${formatKESLabel(data?.outstanding)}`,
      icon: AlertTriangle,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Portfolio performance and recent activity at a glance."
        actions={
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm font-bold hover:bg-primary/90"
          >
            <Plus className="size-4" /> New Property
          </Link>
        }
      />

      <div className="px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-px bg-border border border-border mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-background p-6">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-3">
                <s.icon className="size-3.5" strokeWidth={1.75} />
                {s.label}
              </div>
              <div className="text-2xl font-mono font-medium tracking-tight">
                {isLoading ? "—" : s.value}
              </div>
            </div>
          ))}
        </div>

        <div className="border border-border bg-background">
          <div className="border-b border-border px-6 py-4 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                Timeline
              </div>
              <h2 className="text-lg font-bold">Recent Activity</h2>
            </div>
          </div>
          {isLoading ? (
            <div className="px-6 py-12 text-sm text-muted-foreground">Loading…</div>
          ) : (data?.activity ?? []).length === 0 ? (
            <div className="px-6 py-12 text-sm text-muted-foreground text-center">
              No activity yet. Add your first property to get started.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {data!.activity.map((a) => (
                <li key={a.id} className="px-6 py-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold">{a.action}</div>
                    {a.description && (
                      <div className="text-sm text-muted-foreground mt-0.5">{a.description}</div>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground shrink-0">
                    {formatDate(a.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
