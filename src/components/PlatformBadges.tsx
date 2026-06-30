import { PLATFORMS, getPlatform } from "@/lib/platforms";

interface Props {
  platforms?: string[] | null;
  size?: "sm" | "md";
  showLabel?: boolean;
  className?: string;
}

export function PlatformBadges({ platforms, size = "sm", showLabel = false, className = "" }: Props) {
  if (!platforms || platforms.length === 0) return null;
  const px = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const pad = size === "sm" ? "p-1" : "px-2 py-1";
  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`}>
      {platforms.map((value) => {
        const p = getPlatform(value);
        if (!p) return null;
        const Icon = p.icon;
        return (
          <span
            key={value}
            title={p.label}
            aria-label={p.label}
            className={`inline-flex items-center gap-1 rounded-md text-white ${pad}`}
            style={{ backgroundColor: p.color }}
          >
            <Icon className={px} />
            {showLabel && <span className="text-[10px] font-medium">{p.label}</span>}
          </span>
        );
      })}
    </div>
  );
}

export { PLATFORMS };
