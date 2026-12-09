"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

type ButtonProps = React.ComponentProps<typeof Button>

interface IconButtonProps extends Omit<ButtonProps, "children" | "size" | "aria-label"> {
  icon: LucideIcon
  /** Shown in the tooltip and read by screen readers. Pass a translated string. */
  label: string
  size?: "icon" | "icon-sm" | "icon-lg"
  /** Hide the tooltip (e.g. while dragging). The aria-label stays. */
  hideTooltip?: boolean
  tooltipSide?: React.ComponentProps<typeof TooltipContent>["side"]
}

/**
 * The one way to render an icon-only button: same size, a gray tooltip and an
 * aria-label every time. Don't hand-roll Tooltip + Button size="icon", and don't use title=.
 */
function IconButton({
  icon: Icon,
  label,
  size = "icon-sm",
  variant = "ghost",
  hideTooltip,
  tooltipSide,
  ...props
}: IconButtonProps) {
  const button = (
    <Button type="button" variant={variant} size={size} aria-label={label} {...props}>
      <Icon aria-hidden />
    </Button>
  )

  if (hideTooltip) return button

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side={tooltipSide}>{label}</TooltipContent>
    </Tooltip>
  )
}

export { IconButton }
export type { IconButtonProps }
