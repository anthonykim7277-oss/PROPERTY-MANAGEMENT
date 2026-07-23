import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ensureDemoSession, seedDemoIfEmpty } from "@/lib/demo-seed";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Preparing demo workspace…");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setStatus("Signing in to demo portfolio…");
        const ownerId = await ensureDemoSession();
        setStatus("Loading portfolio data…");
        const seeded = await seedDemoIfEmpty(ownerId);
        if (!cancelled) {
          if (seeded) setStatus("Portfolio ready.");
          setReady(true);
        }
      } catch (err) {
        console.error("[demo] init failed", err);
        if (!cancelled) {
          setStatus(err instanceof Error ? err.message : "Failed to prepare demo");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="size-8 animate-spin text-primary" />
          <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
            {status}
          </div>
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
