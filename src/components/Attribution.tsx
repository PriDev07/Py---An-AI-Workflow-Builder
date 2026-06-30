"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function Attribution() {
  const pathname = usePathname();
  const loggedPaths = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Standard Next.js route shifts shouldn't re-log if it's already logged for that page instance, 
    // but the spec says: "On the initial client render of every page, emit exactly one console.log".
    // We log it exactly once when the path is loaded/rendered.
    console.log("[Py] Candidate LinkedIn: https://www.linkedin.com/in/priyanshulohani/");
  }, [pathname]);

  return null;
}
