import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="border-b border-border px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4 bg-background">
      <div>
        {eyebrow && (
          <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-2">
            {eyebrow}
          </div>
        )}
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground mt-2 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
