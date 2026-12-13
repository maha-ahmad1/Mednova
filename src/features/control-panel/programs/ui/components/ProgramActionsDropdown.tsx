import { Eye, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ProgramActionsDropdownProps {
  onView: () => void;
  onDelete: () => void;
}

// "تحديث" (edit) was removed: /control-panel/programs/{id}/edit has no route (404).
export function ProgramActionsDropdown({ onView, onDelete }: ProgramActionsDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="خيارات البرنامج" className="cursor-pointer">
          <MoreHorizontal className="h-4 w-4 cursor-pointer" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={onView} className="cursor-pointer text-right" dir="rtl">
          <Eye className="h-4 w-4" />
          عرض التفاصيل
        </DropdownMenuItem>

        <DropdownMenuItem variant="destructive" onClick={onDelete} className="cursor-pointer text-right" dir="rtl">
          <Trash2 className="h-4 w-4" />
          حذف
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
