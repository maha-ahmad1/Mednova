import { memo } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ControlPanelProgram } from "../../types/program";
import { ProgramActionsDropdown } from "./ProgramActionsDropdown";
import { ProgramStatusDropdown, statusClasses, statusLabels } from "./ProgramStatusDropdown";

interface ProgramRowProps {
  program: ControlPanelProgram;
  /**
   * The admin's own program: they publish it themselves from here (the admin course flow).
   * Specialists' programs are only decided from the review page, after every video is reviewed.
   */
  isOwnProgram: boolean;
  isUpdatingStatus?: boolean;
  onStatusChange: (status: "approved" | "rejected") => void;
  onView: () => void;
  onDelete: () => void;
}

function ProgramRowComponent({
  program,
  isOwnProgram,
  isUpdatingStatus = false,
  onStatusChange,
  onView,
  onDelete,
}: ProgramRowProps) {
  // Show the real status (archived/published were all shown as "draft" before).
  const status = statusLabels[program.status] ? program.status : "draft";

  return (
    <tr className="border-t align-middle">
      <td className="px-4 py-3">{program.id}</td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative h-12 w-16 overflow-hidden rounded-md bg-muted">
            {program.coverImage ? (
              <Image src={program.coverImage} alt={program.title} fill className="object-cover" unoptimized />
            ) : null}
          </div>
          <span className="font-medium text-foreground">{program.title}</span>
        </div>
      </td>
      <td className="px-4 py-3">{program.creator}</td>
      <td className="px-4 py-3">
        {isOwnProgram ? (
          <ProgramStatusDropdown status={status} isLoading={isUpdatingStatus} onSelectStatus={onStatusChange} />
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={cn("rounded-full", statusClasses[status])}>
              {statusLabels[status]}
            </Badge>
            {status === "pending" && (
              <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                <Link href={`/control-panel/programs/${program.id}`}>مراجعة</Link>
              </Button>
            )}
          </div>
        )}
      </td>
      {/* <td className="px-4 py-3">
        <Badge variant={program.isApproved ? "default" : "secondary"}>
          {program.isApproved ? "Approved" : "Pending"}
        </Badge>
      </td> */}
      <td className="px-4 py-3">{program.price ?? "-"}</td>
      <td className="px-4 py-3">{program.currency ?? "-"}</td>
      <td className="px-4 py-3">
        <ProgramActionsDropdown onView={onView} onDelete={onDelete} />
      </td>
    </tr>
  );
}

export const ProgramRow = memo(ProgramRowComponent);
