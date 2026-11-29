"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, X, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { logger } from "@/utils/logger";
import { describeError } from "@/utils/logUtils";

interface RejectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => Promise<void>;
  isLoading?: boolean;
  // "cancel": the patient cancels their own pending request; "reject": the specialist rejects it.
  mode?: "cancel" | "reject";
}

export default function RejectDialog({
  open,
  onOpenChange,
  onConfirm,
  isLoading = false,
  mode = "reject",
}: RejectDialogProps) {
  const locale = useLocale();
  const dir: "rtl" | "ltr" = locale === "ar" ? "rtl" : "ltr";
  const t = useTranslations(
    mode === "cancel"
      ? "consultations.cancelDialog"
      : "consultations.rejectDialog",
  );
  const tCommon = useTranslations("common");
  const [rejectionReason, setRejectionReason] = useState("");

  const handleConfirm = async () => {
    if (!rejectionReason.trim()) {
      toast.error(t("reasonRequiredToast"));
      return;
    }

    try {
      await onConfirm(rejectionReason);
      setRejectionReason("");
    } catch (error) {
      logger.error("Reject dialog confirm failed", describeError(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" dir={dir}>
        <DialogHeader className=" ms-2 mt-2">
          <DialogTitle className="flex items-center gap-2 text-red-600">
            {/* <AlertTriangle className="w-5 h-5" /> */}
            {t("title")}
          </DialogTitle>
          {/* <DialogDescription className="text-right">
            هل أنت متأكد من رفض طلب الاستشارة؟ يرجى إدخال سبب الرفض وسيتم إعلام المريض به.
          </DialogDescription> */}
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 my-2">
            <Label htmlFor="rejectionReason" className="text-start block">
              {t("reasonLabel")}
              <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="rejectionReason"
              placeholder={t("reasonPlaceholder")}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              disabled={isLoading}
              className="min-h-[100px] resize-none text-start"
              dir={dir}
            />
            {mode === "reject" && (
              <p className="text-xs text-gray-500 text-start">
                {t("reasonNote")}
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              setRejectionReason("");
            }}
            disabled={isLoading}
            className="flex-1"
          >
            {tCommon("cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading || !rejectionReason.trim()}
            className="flex-1"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin ml-2" />
                {t("confirmingButton")}
              </>
            ) : (
              <>
                {/* <X className="w-4 h-4 ml-2" /> */}
                {t("confirmButton")}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
