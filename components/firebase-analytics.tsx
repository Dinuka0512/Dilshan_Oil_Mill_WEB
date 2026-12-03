"use client";

import { useEffect } from "react";

import { firebaseApp } from "@/lib/firebase/client";

export function FirebaseAnalytics() {
  useEffect(() => {
    let cancelled = false;

    import("firebase/analytics")
      .then(async ({ getAnalytics, isSupported }) => {
        if (cancelled || !(await isSupported())) return;
        getAnalytics(firebaseApp);
      })
      .catch(() => {
        // Analytics is optional; the app keeps working without it.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
