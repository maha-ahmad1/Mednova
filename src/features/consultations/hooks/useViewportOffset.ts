"use client";

import { useEffect, useState } from "react";

/**
 * Vertical space the page needs around an element: everything above it (app header, banners,
 * padding) plus the bottom padding of its ancestors. `100dvh - offset` is the height at which
 * the element fits the viewport without scrolling the page.
 */
export function useViewportOffset() {
  // A callback ref, because the element may mount after a loading state.
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [offset, setOffset] = useState<number | null>(null);

  useEffect(() => {
    if (!element) return;

    const measure = () => {
      let next = element.getBoundingClientRect().top + window.scrollY;
      for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
        const style = window.getComputedStyle(node);
        next += parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth);
      }
      setOffset(Math.ceil(next));
    };

    measure();
    // The body resizes when a banner or the header above the element changes height.
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [element]);

  return { ref: setElement, offset };
}
