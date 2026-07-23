import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Modal, Field } from "./properties";
import { formatKESLabel, formatDate } from "@/lib/format";
import { toast } from "sonner";
import { Plus, FileText, Loader2, Trash2, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/invoices")({
  component: InvoicesPage,
});

type Invoice = {
  id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string;
  total: number;
  amount_paid: number;
  status: "unpaid" | "paid" | "overdue";
  tenant: { full_name: string; phone: string } | null;
  unit: { unit_number: string; property: { name: string } | null } | null;
};

function InvoicesPage() {
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: async (): Promise<Invoice[]> => {
      const { data, error } = await supabase
        .from("invoices")
        .select(
          "id, invoice_number, issue_date, due_date, total, amount_paid, status, tenant:tenants(full_name, phone), unit:units(unit_number, property:properties(name))",
        )
        .order("issue_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Invoice[];
    },
  });

  const markPaid = async (id: string, total: number) => {
    const { error } = await supabase
      .from("invoices")
      .update({
        status: "paid",
        amount_paid: total,
        paid_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Invoice marked as paid");
    qc.invalidateQueries({ queryKey: ["invoices"] });
    qc.invalidateQueries({ queryKey: ["dashboard-summary"] });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Billing"
        title="Invoices"
        description="Generate and track rent invoices with utility & service charges."
        actions={
          <button
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm font-bold hover:bg-primary/90"
          >
            <Plus className="size-4" /> New Invoice
          </button>
        }
      />

      <div className="px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : (data ?? []).length === 0 ? (
          <div className="border border-dashed border-border p-16 text-center">
            <div className="size-12 bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4">
              <FileText className="size-6" strokeWidth={1.75} />
            </div>
            <h3 className="text-lg font-bold mb-2">No invoices yet</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              Create your first invoice for a tenant.
            </p>
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 text-sm font-bold hover:bg-primary/90"
            >
              <Plus className="size-4" /> New Invoice
            </button>
          </div>
        ) : (
          <div className="border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">Invoice</th>
                  <th className="text-left px-4 py-3">Tenant</th>
                  <th className="text-left px-4 py-3">Unit</th>
                  <th className="text-left px-4 py-3">Due</th>
                  <th className="text-right px-4 py-3">Amount</th>
                  <th className="text-right px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data!.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 font-mono text-xs font-medium">
                      {inv.invoice_number}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{inv.tenant?.full_name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {inv.tenant?.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {inv.unit ? (
                        <div>
                          <div className="font-mono">{inv.unit.unit_number}</div>
                          <div className="text-xs text-muted-foreground">
                            {inv.unit.property?.name}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">{formatDate(inv.due_date)}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium">
                      {formatKESLabel(Number(inv.total)).replace("KES ", "")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {inv.status !== "paid" && (
                        <button
                          onClick={() => markPaid(inv.id, Number(inv.total))}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                        >
                          <CheckCircle2 className="size-3" /> Mark paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showNew && (
        <NewInvoiceModal
          onClose={() => setShowNew(false)}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: ["invoices"] });
            qc.invalidateQueries({ queryKey: ["dashboard-summary"] });
            setShowNew(false);
          }}
        />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "paid"
      ? "bg-success/15 text-success"
      : status === "overdue"
        ? "bg-destructive/15 text-destructive"
        : "bg-warning/20 text-warning-foreground";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${cls}`}
    >
      {status}
    </span>
  );
}

function NewInvoiceModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [tenantId, setTenantId] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [items, setItems] = useState<{ description: string; amount: number }[]>([
    { description: "Rent", amount: 0 },
  ]);
  const [saving, setSaving] = useState(false);

  const { data: tenants } = useQuery({
    queryKey: ["tenants-with-lease"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tenants")
        .select(
          "id, full_name, phone, leases(id, monthly_rent, status, unit:units(id, unit_number, property:properties(name)))",
        )
        .eq("archived", false);
      if (error) throw error;
      return data ?? [];
    },
  });

  const selectedTenant = tenants?.find((t) => t.id === tenantId);
  const activeLease = selectedTenant?.leases.find((l) => l.status === "active");

  // Auto-fill rent
  const selectTenant = (id: string) => {
    setTenantId(id);
    const t = tenants?.find((x) => x.id === id);
    const l = t?.leases.find((x) => x.status === "active");
    if (l) {
      setItems((prev) => {
        const hasRent = prev.some((i) => i.description.toLowerCase() === "rent");
        if (hasRent) {
          return prev.map((i) =>
            i.description.toLowerCase() === "rent" ? { ...i, amount: Number(l.monthly_rent) } : i,
          );
        }
        return [{ description: "Rent", amount: Number(l.monthly_rent) }, ...prev];
      });
    }
  };

  const subtotal = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const owner_id = userRes.user.id;

      const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;
      const { data: inv, error } = await supabase
        .from("invoices")
        .insert({
          owner_id,
          tenant_id: tenantId,
          lease_id: activeLease?.id ?? null,
          unit_id: activeLease?.unit?.id ?? null,
          invoice_number: invoiceNumber,
          due_date: dueDate,
          subtotal,
          total: subtotal,
          status: "unpaid",
        })
        .select()
        .single();
      if (error) throw error;

      const rows = items
        .filter((i) => i.description && i.amount > 0)
        .map((i) => ({
          invoice_id: inv.id,
          owner_id,
          description: i.description,
          amount: i.amount,
        }));
      if (rows.length > 0) {
        await supabase.from("invoice_items").insert(rows);
      }

      await supabase.from("activity_log").insert({
        owner_id,
        action: "Invoice created",
        entity_type: "invoice",
        entity_id: inv.id,
        description: `${invoiceNumber} · ${selectedTenant?.full_name ?? ""}`,
      });

      toast.success("Invoice created");
      onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create invoice");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title="New Invoice" wide>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Tenant" required>
          <select
            required
            value={tenantId}
            onChange={(e) => selectTenant(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm"
          >
            <option value="">— Select tenant —</option>
            {tenants?.map((t) => {
              const active = t.leases.find((l) => l.status === "active");
              return (
                <option key={t.id} value={t.id}>
                  {t.full_name} {active?.unit ? `· ${active.unit.property?.name} ${active.unit.unit_number}` : "(no lease)"}
                </option>
              );
            })}
          </select>
        </Field>

        <Field label="Due date">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
          />
        </Field>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Line items
            </label>
            <button
              type="button"
              onClick={() => setItems([...items, { description: "", amount: 0 }])}
              className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
            >
              <Plus className="size-3" /> Add item
            </button>
          </div>
          <div className="space-y-2">
            {items.map((item, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={item.description}
                  onChange={(e) => {
                    const next = [...items];
                    next[i] = { ...next[i], description: e.target.value };
                    setItems(next);
                  }}
                  placeholder="Description (e.g. Water, Garbage)"
                  className="flex-1 border border-input bg-background px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.amount}
                  onChange={(e) => {
                    const next = [...items];
                    next[i] = { ...next[i], amount: Number(e.target.value) };
                    setItems(next);
                  }}
                  placeholder="0.00"
                  className="w-32 border border-input bg-background px-3 py-2 text-sm font-mono text-right"
                />
                <button
                  type="button"
                  onClick={() => setItems(items.filter((_, x) => x !== i))}
                  className="p-2 hover:bg-muted"
                  aria-label="Remove"
                >
                  <Trash2 className="size-4 text-muted-foreground" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center pt-4 mt-4 border-t border-border">
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              Total
            </span>
            <span className="font-mono text-lg font-medium">{formatKESLabel(subtotal)}</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold border border-input hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !tenantId || subtotal === 0}
            className="px-4 py-2 text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            Create Invoice
          </button>
        </div>
      </form>
    </Modal>
  );
}
