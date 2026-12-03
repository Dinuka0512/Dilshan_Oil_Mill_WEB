"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { LoadingScreen } from "@/components/common/loading-screen";
import { useAuth } from "@/lib/firebase/auth-provider";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/splash");
    }
  }, [loading, user, router]);

  if (loading) {
    return <LoadingScreen label="Checking your session…" />;
  }

  if (!user) {
    return <LoadingScreen label="Taking you to sign in…" />;
  }

  return <>{children}</>;
}
