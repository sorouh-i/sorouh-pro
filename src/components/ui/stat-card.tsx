import { type LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendLabel,
  href,
  color = "blue",
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  trendLabel?: string;
  href?: string;
  color?: "blue" | "emerald" | "amber" | "indigo" | "red";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300",
    red: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300",
  };

  const Wrapper: any = href ? "a" : "div";
  const props = href ? { href } : {};

  return (
    <Wrapper
      {...props}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:p-5"
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <div className={`shrink-0 rounded-lg p-1.5 ${colors[color]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {/* القيمة — تصغر تلقائياً عند الحاجة */}
      <p
        className="mt-2 break-words text-lg font-bold tabular-nums leading-tight text-slate-900 sm:mt-3 sm:text-2xl lg:text-3xl"
        style={{ wordBreak: "keep-all", overflowWrap: "anywhere" }}
      >
        {value}
      </p>
      {trendLabel && trend && (
        <div className="mt-1 flex min-w-0 items-center gap-1">
          {trend === "up" && <TrendingUp className="h-3 w-3 shrink-0 text-emerald-600" />}
          {trend === "down" && <TrendingDown className="h-3 w-3 shrink-0 text-red-600" />}
          <p className={`truncate text-xs ${trend === "up" ? "text-emerald-600" : trend === "down" ? "text-red-600" : "text-slate-500"}`}>
            {trendLabel}
          </p>
        </div>
      )}
    </Wrapper>
  );
}
