"use client";

import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { navigation } from "@/lib/navigation";

export function MobileHeader() {
  const pathname = usePathname();
  const activeItem = navigation.find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  );
  const title =
    pathname === "/" ? "Today" : (activeItem?.label ?? "Dilshan Oil Mill");

  return (
    <header className="sticky top-0 z-20 flex min-h-12 items-center justify-between gap-3 border-b bg-background/95 px-3 py-1.5 backdrop-blur sm:min-h-14 sm:px-4 md:hidden">
      <span className="min-w-0 truncate text-[15px] font-semibold text-brand-dark sm:text-base">
        {title}
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle className="size-8" />
        <BrandLogo priority className="h-8 w-auto shrink-0 sm:h-9" />
      </div>
    </header>
  );
}
