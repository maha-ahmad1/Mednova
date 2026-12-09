import type { ReactNode } from "react";

/**
 * The learning page is a focus view: it renders its own header (brand, program, progress)
 * instead of the site navbar, like Udemy/Coursera. Kept as a route segment for that reason.
 */
export default function LearnLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
