"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, MoreHorizontal } from "lucide-react";

import { ThemeToggle } from "@/components/common/theme-toggle";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/lib/firebase/auth-provider";
import { primaryNavigation, secondaryNavigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const moreActive = secondaryNavigation.some((item) =>
    pathname.startsWith(item.href),
  );

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card/95 px-1 pt-1 pb-[calc(0.3rem+env(safe-area-inset-bottom,0px))] backdrop-blur md:hidden">
      {primaryNavigation.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-1 text-[10px] font-semibold min-[380px]:text-[11px]",
              active ? "text-brand-dark" : "text-muted-foreground",
            )}
          >
            <item.icon
              className={cn("size-5", active && "stroke-brand")}
              strokeWidth={active ? 2.2 : 1.8}
            />
            {item.shortLabel}
          </Link>
        );
      })}

      <Sheet>
        <SheetTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-1 text-[10px] font-semibold min-[380px]:text-[11px]",
              moreActive ? "text-brand-dark" : "text-muted-foreground",
            )}
          >
            <MoreHorizontal
              className={cn("size-5", moreActive && "stroke-brand")}
              strokeWidth={moreActive ? 2.2 : 1.8}
            />
            More
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-xl">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
            <SheetDescription>Other sections of the mill</SheetDescription>
          </SheetHeader>
          <div className="grid gap-1 px-4 pb-2">
            {secondaryNavigation.map((item) => (
              <SheetClose asChild key={item.href}>
                <Link
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-brand-soft"
                >
                  <item.icon className="size-[18px]" />
                  {item.label}
                </Link>
              </SheetClose>
            ))}
          </div>
          <div className="space-y-1 border-t px-4 pt-2 pb-2">
            <ThemeToggle />
            <SheetClose asChild>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-danger hover:bg-danger-soft"
              >
                <LogOut className="size-[18px]" />
                Logout
              </button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
