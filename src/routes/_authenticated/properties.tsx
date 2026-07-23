import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { formatKESLabel } from "@/lib/format";
import { toast } from "sonner";
import { Plus, Building2, X, Loader2, Home, DoorOpen } from "lucide-react";

export const Route = createFileRoute("/_authenticated/properties")({
  component: PropertiesPage,
});

type Property = {
  id: string;
  name: string;
  location: string | null;
  description: string | null;
  units: { id: string; status: string; rent_amount: number }[];
};

function PropertiesPage() {
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["properties"],
    queryFn: async (): Promise<Property[]> => {
      const { data, error } = await supabase
        .from("properties")
        .select("id, name, location, description, units(id, status, rent_amount)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Property[];
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Portfolio"
        title="Properties"
        description="Manage properties and their units. Each property can contain multiple rental units."
        actions={
          <button
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm font-bold hover:bg-primary/90"
          >
            <Plus className="size-4" /> New Property
          </button>
        }
      />

      <div className="px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : (data ?? []).length === 0 ? (
          <EmptyState onAdd={() => setShowNew(true)} />
        ) : (
          <div className="grid gap-px bg-border border border-border md:grid-cols-2 xl:grid-cols-3">
            {data!.map((p) => {
              const occupied = p.units.filter((u) => u.status === "occupied").length;
              const rent = p.units
                .filter((u) => u.status === "occupied")
                .reduce((s, u) => s + Number(u.rent_amount || 0), 0);
              return (
                <button
                  key={p.id}
                  onClick={() => setSelected(p.id)}
                  className="bg-background p-6 text-left hover:bg-muted transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="size-10 bg-primary-soft text-primary flex items-center justify-center">
                      <Building2 className="size-5" strokeWidth={1.75} />
                    </div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                      {p.units.length} unit{p.units.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mb-1">{p.name}</h3>
                  {p.location && (
                    <p className="text-sm text-muted-foreground mb-4">{p.location}</p>
                  )}
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                        Occupancy
                      </div>
                      <div className="font-mono font-medium">
                        {occupied} / {p.units.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                        Rent (KES)
                      </div>
                      <div className="font-mono font-medium">{formatKESLabel(rent).replace("KES ", "")}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {showNew && (
        <NewPropertyModal
          onClose={() => setShowNew(false)}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: ["properties"] });
            setShowNew(false);
          }}
        />
      )}

      {selected && (
        <PropertyDetailModal
          propertyId={selected}
          onClose={() => setSelected(null)}
          onChanged={() => qc.invalidateQueries({ queryKey: ["properties"] })}
        />
      )}
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="border border-dashed border-border p-16 text-center">
      <div className="size-12 bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4">
        <Building2 className="size-6" strokeWidth={1.75} />
      </div>
      <h3 className="text-lg font-bold mb-2">No properties yet</h3>
      <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
        Add your first property to start tracking units, tenants, and payments.
      </p>
      <button
        onClick={onAdd}
        className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 text-sm font-bold hover:bg-primary/90"
      >
        <Plus className="size-4" /> Add Property
      </button>
    </div>
  );
}

function NewPropertyModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("properties")
        .insert({ name, location, description, owner_id: user.user.id })
        .select()
        .single();
      if (error) throw error;
      await supabase.from("activity_log").insert({
        owner_id: user.user.id,
        action: "Property created",
        entity_type: "property",
        entity_id: data.id,
        description: name,
      });
      toast.success("Property added");
      onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add property");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title="New Property">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" required>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. Riverside Apartments"
          />
        </Field>
        <Field label="Location">
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. Kilimani, Nairobi"
          />
        </Field>
        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>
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
            Create Property
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PropertyDetailModal({
  propertyId,
  onClose,
  onChanged,
}: {
  propertyId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);

  const { data: property, isLoading } = useQuery({
    queryKey: ["property", propertyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("properties")
        .select("*, units(id, unit_number, unit_type, rent_amount, deposit_amount, status)")
        .eq("id", propertyId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  return (
    <Modal onClose={onClose} title={property?.name ?? "Property"} wide>
      {isLoading || !property ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : (
        <div className="space-y-6">
          {property.location && (
            <div className="text-sm text-muted-foreground">{property.location}</div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                Units ({property.units.length})
              </h3>
              <button
                onClick={() => setShowAdd(true)}
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
              >
                <Plus className="size-3" /> Add units
              </button>
            </div>
            {property.units.length === 0 ? (
              <div className="border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No units yet.
              </div>
            ) : (
              <div className="border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                    <tr>
                      <th className="text-left px-4 py-2">Unit</th>
                      <th className="text-left px-4 py-2">Type</th>
                      <th className="text-right px-4 py-2">Rent</th>
                      <th className="text-right px-4 py-2">Deposit</th>
                      <th className="text-right px-4 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {property.units.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-mono font-medium">{u.unit_number}</td>
                        <td className="px-4 py-3">{prettyUnitType(u.unit_type)}</td>
                        <td className="px-4 py-3 text-right font-mono">
                          {formatKESLabel(Number(u.rent_amount)).replace("KES ", "")}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          {formatKESLabel(Number(u.deposit_amount)).replace("KES ", "")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase ${
                              u.status === "occupied"
                                ? "bg-success/15 text-success"
                                : "bg-warning/20 text-warning-foreground"
                            }`}
                          >
                            {u.status === "occupied" ? (
                              <Home className="size-3" />
                            ) : (
                              <DoorOpen className="size-3" />
                            )}
                            {u.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showAdd && (
        <AddUnitsModal
          propertyId={propertyId}
          onClose={() => setShowAdd(false)}
          onDone={() => {
            qc.invalidateQueries({ queryKey: ["property", propertyId] });
            onChanged();
            setShowAdd(false);
          }}
        />
      )}
    </Modal>
  );
}

function AddUnitsModal({
  propertyId,
  onClose,
  onDone,
}: {
  propertyId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [bulk, setBulk] = useState(false);
  const [prefix, setPrefix] = useState("A");
  const [start, setStart] = useState(1);
  const [count, setCount] = useState(5);
  const [unitNumber, setUnitNumber] = useState("");
  const [unitType, setUnitType] = useState("one_bedroom");
  const [rent, setRent] = useState(0);
  const [deposit, setDeposit] = useState(0);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const rows = bulk
        ? Array.from({ length: count }, (_, i) => ({
            property_id: propertyId,
            owner_id: userRes.user!.id,
            unit_number: `${prefix}${start + i}`,
            unit_type: unitType as never,
            rent_amount: rent,
            deposit_amount: deposit,
          }))
        : [
            {
              property_id: propertyId,
              owner_id: userRes.user.id,
              unit_number: unitNumber,
              unit_type: unitType as never,
              rent_amount: rent,
              deposit_amount: deposit,
            },
          ];
      const { error } = await supabase.from("units").insert(rows);
      if (error) throw error;
      toast.success(`${rows.length} unit${rows.length === 1 ? "" : "s"} added`);
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add units");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Add Units">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex gap-2 border border-input p-1">
          <button
            type="button"
            onClick={() => setBulk(false)}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest ${!bulk ? "bg-primary text-primary-foreground" : ""}`}
          >
            Single
          </button>
          <button
            type="button"
            onClick={() => setBulk(true)}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest ${bulk ? "bg-primary text-primary-foreground" : ""}`}
          >
            Bulk
          </button>
        </div>
        {bulk ? (
          <div className="grid grid-cols-3 gap-3">
            <Field label="Prefix">
              <input
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="w-full border border-input bg-background px-3 py-2.5 text-sm"
              />
            </Field>
            <Field label="Start #">
              <input
                type="number"
                min={0}
                value={start}
                onChange={(e) => setStart(Number(e.target.value))}
                className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
              />
            </Field>
            <Field label="Count">
              <input
                type="number"
                min={1}
                max={100}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
              />
            </Field>
          </div>
        ) : (
          <Field label="Unit number" required>
            <input
              required
              value={unitNumber}
              onChange={(e) => setUnitNumber(e.target.value)}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm"
              placeholder="e.g. A1"
            />
          </Field>
        )}
        <Field label="Unit type">
          <select
            value={unitType}
            onChange={(e) => setUnitType(e.target.value)}
            className="w-full border border-input bg-background px-3 py-2.5 text-sm"
          >
            <option value="studio">Studio</option>
            <option value="bedsitter">Bedsitter</option>
            <option value="one_bedroom">1 Bedroom</option>
            <option value="two_bedroom">2 Bedroom</option>
            <option value="three_bedroom">3 Bedroom</option>
            <option value="commercial">Commercial</option>
            <option value="other">Other</option>
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Rent (KES)">
            <input
              type="number"
              min={0}
              value={rent}
              onChange={(e) => setRent(Number(e.target.value))}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
            />
          </Field>
          <Field label="Deposit (KES)">
            <input
              type="number"
              min={0}
              value={deposit}
              onChange={(e) => setDeposit(Number(e.target.value))}
              className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
            />
          </Field>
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
            Add {bulk ? `${count} Units` : "Unit"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Modal({
  children,
  onClose,
  title,
  wide,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} />
      <div
        className={`relative bg-background border border-border shadow-2xl w-full ${wide ? "max-w-2xl" : "max-w-md"} max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="p-1 hover:bg-muted" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2 block">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      {children}
    </div>
  );
}

export function prettyUnitType(t: string): string {
  return (
    {
      studio: "Studio",
      bedsitter: "Bedsitter",
      one_bedroom: "1 Bedroom",
      two_bedroom: "2 Bedroom",
      three_bedroom: "3 Bedroom",
      commercial: "Commercial",
      other: "Other",
    }[t] ?? t
  );
}
