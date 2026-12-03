"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, WifiOff } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
  /** Picks the icon. Defaults to "offline" while the browser reports no connection. */
  variant?: "offline" | "error"
}

/**
 * A page or section that failed to load. Deliberately calm (white card, neutral text):
 * nothing was lost and it isn't the user's fault. Red stays for field errors,
 * destructive confirmations, and failed payments.
 */
export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  variant,
}: ErrorStateProps) {
  const t = useTranslations("apiErrors")
  const isOffline = useIsOffline()
  const resolved = variant ?? (isOffline ? "offline" : "error")

  return (
    <div className="py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-gray-100 bg-white px-6 py-10 text-center shadow-sm">
        {resolved === "offline" ? (
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <WifiOff className="h-8 w-8 text-gray-500" />
          </div>
        ) : (
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
            <AlertTriangle className="h-8 w-8 text-amber-600" />
          </div>
        )}
        <h3 className="mb-2 text-lg font-semibold text-gray-800">{title ?? t("genericTitle")}</h3>
        <p className="text-sm text-muted-foreground">{description ?? t("loadFailed")}</p>
        {onRetry && (
          <Button className="mt-6" onClick={onRetry}>
            {retryLabel ?? t("retry")}
          </Button>
        )}
      </div>
    </div>
  )
}

// Read after mount (not during render) so the server HTML and the first client render match.
function useIsOffline() {
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])

  return offline
}
