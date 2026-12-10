import { AlertTriangle, FileText, SearchIcon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  type: "no-results" | "error" | "empty" | "no-data";
  title: string;
  description: string;
  onAction?: () => void;
  actionText?: string;
  className?: string;
}

// One calm card for every "nothing here" state. Only the icon changes per type;
// no red or blue cards. For a failed request prefer <ErrorState /> (it also handles offline).
const iconByType = {
  "no-results": { icon: SearchIcon, wrap: "bg-gray-100", color: "text-gray-500" },
  error: { icon: AlertTriangle, wrap: "bg-amber-100", color: "text-amber-600" },
  empty: { icon: Users, wrap: "bg-primary/10", color: "text-primary" },
  "no-data": { icon: FileText, wrap: "bg-gray-100", color: "text-gray-500" },
} as const;

export function EmptyState({
  type,
  title,
  description,
  onAction,
  actionText,
  className,
}: EmptyStateProps) {
  const { icon: Icon, wrap, color } = iconByType[type];

  return (
    <section className={cn("px-4 py-12", className)}>
      <div className="mx-auto max-w-md rounded-2xl border border-gray-100 bg-white px-6 py-10 text-center shadow-sm">
        <div className={cn("mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full", wrap)}>
          <Icon className={cn("h-8 w-8", color)} aria-hidden />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-800">{title}</h3>
        <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{description}</p>
        {onAction && actionText && (
          <Button
            className="mt-6"
            variant={type === "empty" ? "default" : "outline"}
            onClick={onAction}
          >
            {actionText}
          </Button>
        )}
      </div>
    </section>
  );
}
