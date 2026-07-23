import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Smartphone, FileText, Users, Wallet, FileSpreadsheet } from "lucide-react";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen font-sans text-foreground bg-background selection:bg-primary/10">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="size-8 bg-primary flex items-center justify-center text-primary-foreground font-extrabold">
              P
            </div>
            <span className="text-lg font-extrabold tracking-tighter uppercase">
              Patrijan <span className="text-primary">Ventures</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#platform" className="hover:text-foreground transition-colors">Platform</a>
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#contact" className="hover:text-foreground transition-colors">Contact</a>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="text-sm font-semibold px-4 py-2 hover:text-primary transition-colors"
            >
              Live Demo
            </Link>
            <Link
              to="/dashboard"
              className="text-sm font-semibold bg-primary text-primary-foreground px-5 py-2.5 hover:bg-primary/90 transition-all shadow-lg shadow-primary/10"
            >
              Enter Dashboard →
            </Link>
          </div>
        </div>
      </nav>

      <main>
        {/* Hero */}
        <section id="platform" className="relative pt-24 pb-20 px-6 border-b border-border overflow-hidden">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-16 items-center">
            <div className="lg:col-span-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-bold tracking-widest uppercase mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                M-Pesa Integrated
              </div>
              <h1 className="text-6xl md:text-7xl font-extrabold tracking-tight leading-[0.95] mb-8">
                Property <br />
                <span className="text-primary">Management</span> <br />
                Refined.
              </h1>
              <p className="text-xl text-muted-foreground max-w-[42ch] mb-10 leading-relaxed">
                A sovereign operating system for Kenyan landlords. Automated M-Pesa reconciliations,
                tenant ledgers, and institutional-grade reporting.
              </p>
              <div className="flex flex-wrap gap-4 items-center">
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  className="px-8 py-4 bg-primary text-primary-foreground font-bold flex items-center gap-3 group hover:bg-primary/90 transition-all"
                >
                  Get Started
                  <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <div className="flex -space-x-2 items-center">
                  <div className="size-10 rounded-full border-2 border-background bg-muted"></div>
                  <div className="size-10 rounded-full border-2 border-background bg-secondary"></div>
                  <div className="size-10 rounded-full border-2 border-background bg-primary-soft"></div>
                  <div className="pl-4 py-2 text-xs font-bold text-muted-foreground uppercase tracking-tighter">
                    Built for Kenyan Estates
                  </div>
                </div>
              </div>
            </div>

            {/* Dashboard mockup */}
            <div className="lg:col-span-6 animate-scale-in [animation-delay:200ms]">
              <div className="bg-card border border-border shadow-2xl overflow-hidden flex aspect-[4/3]">
                <div className="w-16 md:w-48 bg-sidebar flex flex-col p-4 border-r border-sidebar-border">
                  <div className="space-y-4 pt-8">
                    <div className="h-2 w-full bg-sidebar-accent rounded-full"></div>
                    <div className="h-2 w-3/4 bg-sidebar-accent rounded-full"></div>
                    <div className="h-2 w-1/2 bg-sidebar-accent rounded-full"></div>
                    <div className="h-2 w-2/3 bg-sidebar-accent rounded-full"></div>
                  </div>
                </div>
                <div className="flex-1 bg-muted p-6 flex flex-col gap-6">
                  <div className="flex justify-between items-end">
                    <div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">
                        Portfolio Balance
                      </span>
                      <div className="text-2xl font-mono font-medium">KES 2,840,500.00</div>
                    </div>
                    <div className="size-10 bg-primary-soft rounded-full grid place-items-center text-primary">
                      <span className="font-bold">↑</span>
                    </div>
                  </div>
                  <div className="flex-1 border border-dashed border-border p-4 space-y-3 bg-background">
                    <div className="flex justify-between items-center text-[11px] font-mono text-muted-foreground border-b border-border pb-2">
                      <span>TENANT</span>
                      <span>STATUS</span>
                      <span>AMOUNT</span>
                    </div>
                    <div className="flex justify-between items-center text-[12px] font-medium">
                      <span>Kamau, John (B4)</span>
                      <span className="px-2 py-0.5 bg-success/15 text-success rounded-sm text-[10px] font-bold">
                        M-PESA PAID
                      </span>
                      <span className="font-mono">45,000.00</span>
                    </div>
                    <div className="flex justify-between items-center text-[12px] font-medium">
                      <span>Otieno, Sarah (A12)</span>
                      <span className="px-2 py-0.5 bg-warning/20 text-warning-foreground rounded-sm text-[10px] font-bold">
                        PENDING
                      </span>
                      <span className="font-mono">38,500.00</span>
                    </div>
                    <div className="flex justify-between items-center text-[12px] font-medium">
                      <span>Wanjiku, Mary (C2)</span>
                      <span className="px-2 py-0.5 bg-success/15 text-success rounded-sm text-[10px] font-bold">
                        M-PESA PAID
                      </span>
                      <span className="font-mono">52,000.00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-24 px-6 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl font-extrabold tracking-tight mb-4">
                Engineered for African Scale
              </h2>
              <p className="text-muted-foreground">
                Comprehensive tools designed specifically for the unique demands of the Kenyan real
                estate market.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="bg-background p-8 group hover:bg-muted transition-colors">
                <div className="flex items-center gap-3 mb-6">
                  <div className="size-12 bg-secondary flex items-center justify-center font-mono font-bold text-sm group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <f.icon className="size-5 text-primary" strokeWidth={1.75} />
                </div>
                <h3 className="text-lg font-bold mb-3">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="bg-foreground text-background py-24 px-6">
          <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">
              Stop chasing rent receipts.
            </h2>
            <p className="text-background/60 text-lg max-w-2xl mb-12">
              Join the modern era of Kenyan property management. Switch to Patrijan Ventures and
              automate your financial future today.
            </p>
            <div className="flex gap-4">
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="px-10 py-5 bg-primary text-primary-foreground font-bold hover:brightness-110 transition-all"
              >
                Create Free Account
              </Link>
              <a
                href="#contact"
                className="px-10 py-5 border border-background/20 text-background font-bold hover:bg-background/5 transition-all"
              >
                Contact Sales
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="py-20 px-6 border-t border-border bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-20">
            <div className="col-span-1">
              <div className="flex items-center gap-2 mb-6">
                <div className="size-6 bg-primary flex items-center justify-center text-primary-foreground text-[10px] font-extrabold">
                  P
                </div>
                <span className="text-sm font-extrabold tracking-tighter uppercase">
                  Patrijan Ventures
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Institutional grade management for the next generation of East African real estate.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest mb-6">Product</h4>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-primary transition-colors">M-Pesa Automation</a></li>
                <li><a href="#features" className="hover:text-primary transition-colors">Financial Reporting</a></li>
                <li><a href="#features" className="hover:text-primary transition-colors">Bulk SMS Alerts</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest mb-6">Legal</h4>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Compliance</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest mb-6">Contact</h4>
              <ul className="space-y-4 text-sm text-muted-foreground font-mono">
                <li>Nairobi, Kenya</li>
                <li>info@patrijan.co.ke</li>
                <li>+254 700 000 000</li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-border text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
            <span>© {new Date().getFullYear()} Patrijan Ventures Limited. All Rights Reserved.</span>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a href="#">LinkedIn</a>
              <a href="#">Twitter</a>
              <a href="#">Facebook</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const FEATURES = [
  {
    icon: Smartphone,
    title: "M-Pesa STK Push",
    body:
      "Initiate payment requests directly to tenant phones. Automatically reconcile Paybill and Till payments.",
  },
  {
    icon: Building2,
    title: "Unified Dashboard",
    body:
      "Monitor multiple properties from a single pane of glass. Track occupancy and delinquency at a glance.",
  },
  {
    icon: FileText,
    title: "Automated Invoicing",
    body:
      "Generate professional invoices and rent receipts every month with water, garbage and service charges.",
  },
  {
    icon: Users,
    title: "Tenant Ledgers",
    body:
      "Full tenant history is preserved indefinitely. Archive past tenants without losing their payment record.",
  },
  {
    icon: Wallet,
    title: "Expense Tracking",
    body:
      "Log repairs, utility bills, and staff salaries. Maintain a clean net operating income statement.",
  },
  {
    icon: FileSpreadsheet,
    title: "Export & Reports",
    body:
      "Export tenant lists and transaction history to CSV in one click. Clean, professional, precise.",
  },
];
