export function formatKES(amount: number | null | undefined, opts?: { compact?: boolean }): string {
  const n = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  if (opts?.compact) {
    return new Intl.NumberFormat("en-KE", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(n);
  }
  return new Intl.NumberFormat("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatKESLabel(amount: number | null | undefined): string {
  return `KES ${formatKES(amount)}`;
}

export function formatDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-KE", { year: "numeric", month: "short", day: "numeric" });
}
