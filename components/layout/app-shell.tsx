import type { ReactNode } from "react";

import { DataStatus } from "@/components/layout/data-status";
import { MobileHeader } from "@/components/layout/mobile-header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="md:pl-56">
        <MobileHeader />
        <main className="mx-auto w-full max-w-[1100px] px-3 pt-4 pb-24 sm:px-4 sm:pt-6 md:px-10 md:pt-8 md:pb-14">
          <DataStatus />
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
