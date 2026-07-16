import { CalendarSkeleton, ListSkeleton, CardsSkeleton } from "@/components/LoadingSkeletons";
import { Skeleton } from "@/components/ui/skeleton";

export type ViewSkeletonVariant =
  | "calendar"
  | "week"
  | "list"
  | "form"
  | "dashboard"
  | "generic";

interface Props {
  variant?: ViewSkeletonVariant;
  className?: string;
}

/**
 * Fallback visual consistente para Suspense e estados de loading.
 * Mantém CalendarSkeleton / ListSkeleton como implementações internas
 * para não quebrar chamadas diretas existentes.
 */
export function ViewSkeleton({ variant = "generic", className }: Props) {
  const wrap = (children: React.ReactNode) => (
    <div className={className ?? "animate-in fade-in-0 duration-200"} aria-busy="true" aria-live="polite">
      {children}
    </div>
  );

  switch (variant) {
    case "calendar":
    case "week":
      return wrap(<CalendarSkeleton />);
    case "list":
      return wrap(<ListSkeleton />);
    case "dashboard":
      return wrap(<CardsSkeleton />);
    case "form":
      return wrap(
        <div className="bg-card rounded-2xl border border-border/70 p-4 sm:p-6 space-y-4 shadow-premium-sm">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
      );
    case "generic":
    default:
      return wrap(
        <div className="bg-card rounded-2xl border border-border/70 p-4 sm:p-6 space-y-3 shadow-premium-sm">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-40 w-full rounded-lg" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
      );
  }
}
