import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Modal, Field, prettyUnitType } from "./properties";
import { toast } from "sonner";
import { Plus, User, Archive, ArchiveRestore, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/tenants")({
  component: TenantsPage,
});

type Tenant = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  id_number: string | null;
  archived: boolean;
  archived_at: string | null;
  created_at: string;
  leases: {
    id: string;
    start_date: string;
    end_date: string | null;
    status: string;
    unit: { unit_number: string; property: { name: string } } | null;
  }[];
};

function TenantsPage() {
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [tab, setTab] = useState<"active" | "archived">("active");

  const { data, isLoading } = useQuery({
    queryKey: ["tenants", tab],
    queryFn: async (): Promise<Tenant[]> => {
      const { data, error } = await supabase
        .from("tenants")
        .select(
          "id, full_name, phone, email, id_number, archived, archived_at, created_at, leases(id, start_date, end_date, status, unit:units(unit_number, property:properties(name)))",
        )
        .eq("archived", tab === "archived")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Tenant[];
    },
  });

  const toggleArchive = async (id: string, archive: boolean) => {
    const { error } = await supabase
      .from("tenants")
      .update({ archived: archive, archived_at: archive ? new Date().toISOString() : null })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (archive) {
      // End active leases and free units
      const { data: activeLeases } = await supabase
        .from("leases")
        .select("id, unit_id")
        .eq("tenant_id", id)
        .eq("status", "active");
      for (const l of activeLeases ?? []) {
        await supabase
          .from("leases")
          .update({ status: "ended", end_date: new Date().toISOString().slice(0, 10) })
          .eq("id", l.id);
        await supabase.from("units").update({ status: "vacant" }).eq("id", l.unit_id);
      }
    }
    toast.success(archive ? "Tenant archived" : "Tenant restored");
    qc.invalidateQueries({ queryKey: ["tenants"] });
  };

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Tenants"
        description="Manage active tenants and archived tenant history."
        actions={
          <button
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm font-bold hover:bg-primary/90"
          >
            <Plus className="size-4" /> New Tenant
          </button>
        }
      />

      <div className="px-6 lg:px-8 py-8">
        <div className="flex gap-2 border-b border-border mb-6">
          {(["active", "archived"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-widest border-b-2 -mb-px transition-colors ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : (data ?? []).length === 0 ? (
          <div className="border border-dashed border-border p-16 text-center">
            <div className="size-12 bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4">
              <User className="size-6" strokeWidth={1.75} />
            </div>
            <h3 className="text-lg font-bold mb-2">
              No {tab === "active" ? "active tenants" : "archived tenants"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {tab === "active"
                ? "Add tenants and assign them to vacant units."
                : "Tenants you archive will appear here for historical reference."}
            </p>
          </div>
        ) : (
          <div className="border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">Name</th>
                  <th className="text-left px-4 py-3">Phone</th>
                  <th className="text-left px-4 py-3">Unit</th>
                  <th className="text-left px-4 py-3">Since</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data!.map((t) => {
                  const active = t.leases.find((l) => l.status === "active");
                  return (
                    <tr key={t.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{t.full_name}</div>
                        {t.email && (
                          <div className="text-xs text-muted-foreground">{t.email}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{t.phone}</td>
                      <td className="px-4 py-3">
                        {active?.unit ? (
                          <div>
                            <div className="font-mono font-medium">{active.unit.unit_number}</div>
                            <div className="text-xs text-muted-foreground">
                              {active.unit.property.name}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(t.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => toggleArchive(t.id, !t.archived)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-input hover:bg-muted"
                        >
                          {t.archived ? (
                            <>
                              <ArchiveRestore className="size-3" /> Restore
                            </>
                          ) : (
                            <>
                              <Archive className="size-3" /> Archive
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showNew && (
        <NewTenantModal
          onClose={() => setShowNew(false)}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: ["tenants"] });
            setShowNew(false);
          }}
        />
      )}
    </div>
  );
}

function NewTenantModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [emergency, setEmergency] = useState("");
  const [unitId, setUnitId] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const { data: vacantUnits } = useQuery({
    queryKey: ["vacant-units"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("units")
        .select("id, unit_number, unit_type, rent_amount, deposit_amount, property:properties(name)")
        .eq("status", "vacant")
        .order("unit_number");
      if (error) throw error;
      return data ?? [];
    },
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const owner_id = userRes.user.id;

      const { data: tenant, error: tErr } = await supabase
        .from("tenants")
        .insert({
          owner_id,
          full_name: fullName,
          phone,
          email: email || null,
          id_number: idNumber || null,
          emergency_contact: emergency || null,
        })
        .select()
        .single();
      if (tErr) throw tErr;

      if (unitId) {
        const unit = vacantUnits?.find((u) => u.id === unitId);
        if (unit) {
          const { error: lErr } = await supabase.from("leases").insert({
            owner_id,
            tenant_id: tenant.id,
            unit_id: unitId,
            start_date: startDate,
            monthly_rent: Number(unit.rent_amount),
            deposit_paid: 0,
            status: "active",
          });
          if (lErr) throw lErr;
          await supabase.from("units").update({ status: "occupied" }).eq("id", unitId);
        }
      }

      await supabase.from("activity_log").insert({
        owner_id,
        action: "Tenant added",
        entity_type: "tenant",
        entity_id: tenant.id,
        description: fullName,
      });

      toast.success("Tenant added");
      onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add tenant");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title="New Tenant" wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Full name" required>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm"
            />
          </Field>
          <Field label="Phone (M-Pesa)" required>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
              placeholder="+254 7XX XXX XXX"
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm"
            />
          </Field>
          <Field label="ID number">
            <input
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
            />
          </Field>
        </div>
        <Field label="Emergency contact">
          <input
            value={emergency}
            onChange={(e) => setEmergency(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm"
            placeholder="Name & phone"
          />
        </Field>
        <div className="border-t border-border pt-4">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
            Assign lease (optional)
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Unit">
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="w-full border border-input bg-background px-3 py-2.5 text-sm"
              >
                <option value="">— No lease yet —</option>
                {vacantUnits?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.property?.name} · {u.unit_number} ({prettyUnitType(u.unit_type)})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Start date">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
              />
            </Field>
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
            disabled={saving}
            className="px-4 py-2 text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            Add Tenant
          </button>
        </div>
      </form>
    </Modal>
  );
}
