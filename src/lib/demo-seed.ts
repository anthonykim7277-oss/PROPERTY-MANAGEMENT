import { supabase } from "@/integrations/supabase/client";

export const DEMO_EMAIL = "governor.demo@patrijan.co.ke";
export const DEMO_PASSWORD = "PatrijanDemo2026!";

/**
 * Ensure a shared demo landlord session is active. Returns the user id.
 * - Tries silent sign-in.
 * - Falls back to sign-up (which also signs in) on first ever run.
 */
export async function ensureDemoSession(): Promise<string> {
  const existing = await supabase.auth.getSession();
  if (existing.data.session?.user) return existing.data.session.user.id;

  const login = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  if (login.data.session?.user) return login.data.session.user.id;

  const signup = await supabase.auth.signUp({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    options: {
      data: { full_name: "Patrijan Demo Portfolio" },
      emailRedirectTo: `${window.location.origin}/dashboard`,
    },
  });
  if (signup.error) throw signup.error;

  // If confirmation is not required, session is set immediately.
  const after = await supabase.auth.getSession();
  if (after.data.session?.user) return after.data.session.user.id;

  // Otherwise try login once more.
  const retry = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  if (retry.error || !retry.data.session)
    throw retry.error ?? new Error("Unable to establish demo session");
  return retry.data.session.user.id;
}

const PROPERTIES = [
  {
    name: "Kilimani Heights",
    location: "Argwings Kodhek Rd, Kilimani, Nairobi",
    description:
      "24-unit mid-rise serviced apartments overlooking Yaya Centre. Concierge, backup power, borehole.",
    image_url:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&q=80",
  },
  {
    name: "Westlands Court",
    location: "Mpaka Road, Westlands, Nairobi",
    description:
      "18 executive 2 & 3 bedroom apartments, fibre-ready, secure gated access with CCTV.",
    image_url:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80",
  },
  {
    name: "Kileleshwa Residences",
    location: "Laikipia Road, Kileleshwa, Nairobi",
    description:
      "12 spacious family apartments with rooftop garden and children's play area.",
    image_url:
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&q=80",
  },
  {
    name: "Lavington Gardens",
    location: "James Gichuru Rd, Lavington, Nairobi",
    description:
      "8 premium townhouses with private gardens, DSQ and covered parking.",
    image_url:
      "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&q=80",
  },
];

const TENANT_POOL = [
  "Wanjiku Kamau", "Brian Otieno", "Aisha Mohamed", "David Kiprop",
  "Faith Njeri", "Peter Mwangi", "Grace Achieng", "Samuel Kariuki",
  "Mercy Wambui", "James Odhiambo", "Lucy Chebet", "Kevin Njoroge",
  "Esther Wairimu", "Dennis Omondi", "Beatrice Nyambura", "Michael Mutua",
  "Sarah Atieno", "Anthony Kimani", "Joyce Adhiambo", "Patrick Waweru",
  "Naomi Cherotich", "Elvis Barasa", "Rebecca Muthoni", "Collins Kiptoo",
  "Diana Wangari", "Isaac Ouma", "Purity Wanjiru", "Gideon Rono",
];

const UNIT_TYPES = ["studio", "bedsitter", "one_bedroom", "two_bedroom", "three_bedroom"] as const;

function rand<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function phone() {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+2547${suffix}`;
}

function rentFor(type: string) {
  switch (type) {
    case "bedsitter": return 18000;
    case "studio": return 25000;
    case "one_bedroom": return 42000;
    case "two_bedroom": return 68000;
    case "three_bedroom": return 105000;
    default: return 45000;
  }
}

/**
 * Seed the demo landlord with a full portfolio if empty.
 * Idempotent: exits early if any property already exists.
 */
export async function seedDemoIfEmpty(ownerId: string): Promise<boolean> {
  const { count } = await supabase
    .from("properties")
    .select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0) return false;

  // Profile
  await supabase.from("profiles").upsert({
    id: ownerId,
    full_name: "Patrijan Demo Portfolio",
    company_name: "Patrijan Ventures Ltd",
    phone: "+254711234567",
    mpesa_shortcode: "247247",
    mpesa_shortcode_type: "paybill",
  });

  // Properties
  const propInsert = PROPERTIES.map((p) => ({ ...p, owner_id: ownerId }));
  const { data: props, error: propErr } = await supabase
    .from("properties")
    .insert(propInsert)
    .select("*");
  if (propErr || !props) throw propErr;

  // Units — per property counts
  const perProperty = [10, 8, 8, 6];
  const unitRows: {
    owner_id: string;
    property_id: string;
    unit_number: string;
    unit_type: (typeof UNIT_TYPES)[number];
    rent_amount: number;
    deposit_amount: number;
    status: "occupied" | "vacant";
  }[] = [];
  props.forEach((p, i) => {
    const count = perProperty[i] ?? 6;
    for (let u = 1; u <= count; u++) {
      const type = rand(UNIT_TYPES);
      const rent = rentFor(type);
      unitRows.push({
        owner_id: ownerId,
        property_id: p.id,
        unit_number: `${String.fromCharCode(65 + Math.floor((u - 1) / 4))}${((u - 1) % 4) + 1}`,
        unit_type: type,
        rent_amount: rent,
        deposit_amount: rent,
        status: Math.random() < 0.82 ? "occupied" : "vacant",
      });
    }
  });
  const { data: units, error: unitErr } = await supabase
    .from("units")
    .insert(unitRows)
    .select("*");
  if (unitErr || !units) throw unitErr;

  const occupied = units.filter((u) => u.status === "occupied");

  // Tenants (one per occupied unit, drawn from pool)
  const names = [...TENANT_POOL].sort(() => Math.random() - 0.5).slice(0, occupied.length);
  const tenantRows = names.map((n, idx) => ({
    owner_id: ownerId,
    full_name: n,
    phone: phone(),
    email: `${n.toLowerCase().replace(/\s+/g, ".")}@gmail.com`,
    id_number: String(20000000 + Math.floor(Math.random() * 9999999)),
    emergency_contact: phone(),
    notes: idx % 5 === 0 ? "Long-standing tenant, excellent payer." : null,
  }));
  const { data: tenants, error: tenErr } = await supabase
    .from("tenants")
    .insert(tenantRows)
    .select("*");
  if (tenErr || !tenants) throw tenErr;

  // Leases
  const today = new Date();
  const leaseRows = occupied.map((u, i) => {
    const start = new Date(today);
    start.setMonth(start.getMonth() - (3 + Math.floor(Math.random() * 18)));
    return {
      owner_id: ownerId,
      unit_id: u.id,
      tenant_id: tenants[i].id,
      start_date: start.toISOString().slice(0, 10),
      end_date: null,
      monthly_rent: u.rent_amount,
      deposit_paid: u.deposit_amount,
      status: "active" as const,
    };
  });
  const { data: leases, error: leaseErr } = await supabase
    .from("leases")
    .insert(leaseRows)
    .select("*");
  if (leaseErr || !leases) throw leaseErr;

  // Invoices — last 4 months per lease + current month
  const invoiceRows: {
    owner_id: string;
    lease_id: string;
    tenant_id: string;
    unit_id: string;
    invoice_number: string;
    issue_date: string;
    due_date: string;
    billing_month: number;
    billing_year: number;
    subtotal: number;
    total: number;
    amount_paid: number;
    status: "paid" | "unpaid" | "overdue";
    paid_at: string | null;
  }[] = [];
  let seq = 1000;
  leases.forEach((l) => {
    for (let m = 4; m >= 0; m--) {
      const issue = new Date(today.getFullYear(), today.getMonth() - m, 1);
      const due = new Date(today.getFullYear(), today.getMonth() - m, 5);
      const isCurrent = m === 0;
      const rand01 = Math.random();
      let status: "paid" | "unpaid" | "overdue";
      let amount_paid = 0;
      let paid_at: string | null = null;
      if (!isCurrent) {
        if (rand01 < 0.85) {
          status = "paid";
          amount_paid = Number(l.monthly_rent);
          const pd = new Date(issue);
          pd.setDate(3 + Math.floor(Math.random() * 6));
          paid_at = pd.toISOString();
        } else if (rand01 < 0.93) {
          status = "unpaid";
          amount_paid = Math.round(Number(l.monthly_rent) * 0.6);
        } else {
          status = "overdue";
        }
      } else {
        if (rand01 < 0.55) {
          status = "paid";
          amount_paid = Number(l.monthly_rent);
          paid_at = new Date().toISOString();
        } else if (rand01 < 0.85) {
          status = "unpaid";
        } else {
          status = "unpaid";
          amount_paid = Math.round(Number(l.monthly_rent) * 0.5);
        }
      }
      invoiceRows.push({
        owner_id: ownerId,
        lease_id: l.id,
        tenant_id: l.tenant_id,
        unit_id: l.unit_id,
        invoice_number: `INV-${issue.getFullYear()}${String(issue.getMonth() + 1).padStart(2, "0")}-${seq++}`,
        issue_date: issue.toISOString().slice(0, 10),
        due_date: due.toISOString().slice(0, 10),
        billing_month: issue.getMonth() + 1,
        billing_year: issue.getFullYear(),
        subtotal: Number(l.monthly_rent),
        total: Number(l.monthly_rent),
        amount_paid,
        status,
        paid_at,
      });
    }
  });
  const { data: invoices, error: invErr } = await supabase
    .from("invoices")
    .insert(invoiceRows)
    .select("id, total, tenant_id, unit_id");
  if (invErr || !invoices) throw invErr;

  // Invoice items (one line per invoice)
  const itemRows = invoices.map((inv) => ({
    owner_id: ownerId,
    invoice_id: inv.id,
    description: "Monthly rent",
    amount: Number(inv.total),
  }));
  await supabase.from("invoice_items").insert(itemRows);

  // Activity log — recent events
  const acts: {
    owner_id: string;
    action: string;
    description: string;
    entity_type: string;
    created_at: string;
  }[] = [
    {
      owner_id: ownerId,
      action: "Portfolio initialised",
      description: `${props.length} properties · ${units.length} units onboarded`,
      entity_type: "portfolio",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
    },
  ];
  const paidInvoices = invoices.filter(() => Math.random() < 0.6).slice(0, 12);
  paidInvoices.forEach((inv, i) => {
    acts.push({
      owner_id: ownerId,
      action: "M-Pesa payment received",
      description: `KES ${Number(inv.total).toLocaleString("en-KE")} · Ref MPX${Math.floor(100000 + Math.random() * 899999)}`,
      entity_type: "invoice",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * (i * 6 + 2)).toISOString(),
    });
  });
  acts.push(
    {
      owner_id: ownerId,
      action: "New lease signed",
      description: `${tenants[0].full_name} — ${occupied[0].unit_number}, ${props[0].name}`,
      entity_type: "lease",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 40).toISOString(),
    },
    {
      owner_id: ownerId,
      action: "Overdue notice sent",
      description: "3 tenants flagged for arrears follow-up.",
      entity_type: "invoice",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    },
  );
  await supabase.from("activity_log").insert(acts);

  return true;
}
