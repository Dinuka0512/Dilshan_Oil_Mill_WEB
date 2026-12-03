import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { AuthGate } from "@/lib/firebase/auth-gate";
import { DataProvider } from "@/lib/firebase/data-provider";

// The dashboard is gated by Firebase auth on the client, so this segment
// cannot render an instant static shell. Opt out of instant-navigation
// validation for the authenticated area.
export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <DataProvider>
        <AppShell>{children}</AppShell>
      </DataProvider>
    </AuthGate>
  );
}

