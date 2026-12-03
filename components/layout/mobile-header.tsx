"use client";

import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/brand-logo";
import { navigation } from "@/lib/navigation";

export function MobileHeader() {
  const pathname = usePathname();
  const activeItem = navigation.find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  );
  const title =
    pathname === "/" ? "Today" : (activeItem?.label ?? "Dilshan Oil Mill");

  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b bg-background/95 px-4 py-2 backdrop-blur md:hidden">
      <span className="truncate text-lg font-semibold text-brand-dark">
        {title}
      </span>
      <BrandLogo priority className="h-14 w-auto shrink-0" />
    </header>
  );
}
