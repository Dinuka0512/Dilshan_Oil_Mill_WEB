"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { SplashScreen } from "@/components/common/splash-screen";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/login");
    }, 2500);

    return () => clearTimeout(timer);
  }, [router]);

  return <SplashScreen fullScreen />;
}
