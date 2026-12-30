import { cn } from "@/lib/utils";

export function Logo({
  size = 32,
  className = "",
  showText = false,
}: {
  size?: number;
  className?: string;
  showText?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <img
        src="/logo.webp"
        alt="صروح الاستثمار"
        width={size}
        height={size}
        className="object-contain"
        style={{ width: size, height: size }}
      />

      {showText && (
        <span className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
          صروح الاستثمار
        </span>
      )}
    </div>
  );
}