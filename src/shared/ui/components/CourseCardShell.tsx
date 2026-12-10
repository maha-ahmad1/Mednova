import type { ReactNode } from "react";
import Image from "next/image";
import { BookOpen } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface CourseCardShellProps {
  /** Used as the cover's alt text. */
  title: string;
  coverImage?: string | null;
  /**
   * Mouse-only shortcut over the whole card. Keyboard and screen-reader users reach the same
   * place through the card's own button or title link, so this one is hidden from them.
   * Leave it out when the card's title link already covers the card (after:inset-0).
   */
  overlayHref?: string;
  /** Chips over the cover, top-start (status, access, "completed"...). */
  coverStart?: ReactNode;
  /** Top-end of the cover (rating badge, actions menu...). Interactive content is allowed. */
  coverEnd?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * The one card shape for every program card: the public catalogue (ProgramCard), the patient's
 * "My programs" (MyCourseCard) and the specialist's programs (ConsultantProgramCard).
 * Same corners, cover height, padding and hover; each card only fills in its own content.
 * Change the look here, not in the cards, so they can't drift apart again.
 */
export function CourseCardShell({
  title,
  coverImage,
  overlayHref,
  coverStart,
  coverEnd,
  className,
  children,
}: CourseCardShellProps) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition-shadow duration-300 hover:shadow-lg",
        className,
      )}
    >
      {overlayHref && (
        <Link href={overlayHref} aria-hidden tabIndex={-1} className="absolute inset-0 z-[1]" />
      )}

      <div className="relative h-44 w-full shrink-0 overflow-hidden bg-muted">
        {coverImage ? (
          <Image
            src={coverImage}
            alt={title}
            fill
            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary/10">
            <BookOpen className="h-10 w-10 text-primary/60" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />

        {coverStart && (
          <div className="pointer-events-none absolute start-3 top-3 z-[2] flex flex-col items-start gap-2">
            {coverStart}
          </div>
        )}
        {coverEnd && <div className="absolute end-3 top-3 z-10">{coverEnd}</div>}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">{children}</div>
    </article>
  );
}
