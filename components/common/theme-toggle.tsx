"use client";

import { useId, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const switchId = useId();
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-brand-soft hover:text-brand-dark",
        className,
      )}
    >
      {isDark ? (
        <Sun className="size-[18px] shrink-0" />
      ) : (
        <Moon className="size-[18px] shrink-0" />
      )}
      <label
        htmlFor={switchId}
        className="flex flex-1 cursor-pointer items-center justify-between gap-3"
      >
        <span>Theme</span>
        <Switch
          id={switchId}
          checked={isDark}
          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
          aria-label="Dark mode"
        />
      </label>
    </div>
  );
}
