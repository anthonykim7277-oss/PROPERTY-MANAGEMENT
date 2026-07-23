import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Field } from "./properties";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userRes.user.id)
        .single();
      if (error) throw error;
      return { profile: data, email: userRes.user.email ?? "" };
    },
  });

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [shortcode, setShortcode] = useState("");
  const [shortcodeType, setShortcodeType] = useState<"paybill" | "till">("paybill");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.profile) {
      setFullName(data.profile.full_name ?? "");
      setCompanyName(data.profile.company_name ?? "");
      setPhone(data.profile.phone ?? "");
      setShortcode(data.profile.mpesa_shortcode ?? "");
      setShortcodeType((data.profile.mpesa_shortcode_type ?? "paybill") as "paybill" | "till");
    }
  }, [data]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: userRes } = await supabase.auth.getUser();
      if (!userRes.user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          company_name: companyName,
          phone,
          mpesa_shortcode: shortcode || null,
          mpesa_shortcode_type: shortcode ? shortcodeType : null,
        })
        .eq("id", userRes.user.id);
      if (error) throw error;
      toast.success("Settings saved");
      qc.invalidateQueries({ queryKey: ["profile"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your landlord profile, M-Pesa configuration, and preferences."
      />
      <div className="px-6 lg:px-8 py-8 max-w-3xl">
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : (
          <form onSubmit={save} className="space-y-8">
            <section className="border border-border bg-background">
              <div className="px-6 py-4 border-b border-border">
                <h2 className="font-bold">Profile</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Signed in as <span className="font-mono">{data?.email}</span>
                </p>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <Field label="Full name">
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full border border-input bg-background px-3 py-2.5 text-sm"
                    />
                  </Field>
                  <Field label="Company name">
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full border border-input bg-background px-3 py-2.5 text-sm"
                      placeholder="e.g. Patrijan Ventures Ltd."
                    />
                  </Field>
                </div>
                <Field label="Contact phone">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
                    placeholder="+254 7XX XXX XXX"
                  />
                </Field>
              </div>
            </section>

            <section className="border border-border bg-background">
              <div className="px-6 py-4 border-b border-border">
                <h2 className="font-bold">M-Pesa Configuration</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Configure your Till or Paybill number for payment reconciliation. STK Push
                  automation activates once Daraja credentials are connected.
                </p>
              </div>
              <div className="p-6 grid md:grid-cols-2 gap-4">
                <Field label="Type">
                  <select
                    value={shortcodeType}
                    onChange={(e) => setShortcodeType(e.target.value as "paybill" | "till")}
                    className="w-full border border-input bg-background px-3 py-2.5 text-sm"
                  >
                    <option value="paybill">Paybill</option>
                    <option value="till">Till Number</option>
                  </select>
                </Field>
                <Field label="Shortcode">
                  <input
                    value={shortcode}
                    onChange={(e) => setShortcode(e.target.value)}
                    className="w-full border border-input bg-background px-3 py-2.5 text-sm font-mono"
                    placeholder="e.g. 174379"
                  />
                </Field>
              </div>
            </section>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 text-sm font-bold hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Save Changes
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
