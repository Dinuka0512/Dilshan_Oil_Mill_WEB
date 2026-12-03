
import Image from "next/image";
import { cn } from "@/lib/utils";

type SplashScreenProps = {
  label?: string;
  fullScreen?: boolean;
  className?: string;
};

export function SplashScreen({
  label = "Loading…",
  fullScreen = false,
  className,
}: SplashScreenProps) {
  return (
    <>
      <style jsx>{`
        @keyframes splashZoom {
          0% {
            opacity: 0;
            transform: scale(0.65);
          }

          60% {
            opacity: 1;
            transform: scale(1.08);
          }

          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes splashRise {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes splashLoading {
          0% {
            transform: translateX(-100%);
          }

          100% {
            transform: translateX(200%);
          }
        }

        .splash-logo {
          animation: splashZoom 0.9s ease-out both;
        }

        .splash-rise {
          animation: splashRise 0.7s ease-out 0.3s both;
        }

        .splash-loader-fill {
          animation: splashLoading 1.2s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .splash-logo,
          .splash-rise,
          .splash-loader-fill {
            animation: none;
          }
        }
      `}</style>

      <div
        aria-label="Loading Dilshan Oil Mill"
        role="status"
        className={cn(
          "relative isolate flex min-h-[50vh] w-full flex-col items-center justify-center gap-7 overflow-hidden bg-background px-5",
          fullScreen && "min-h-screen",
          className,
        )}
      >
        {/* Animated Logo */}
        <div className="relative flex items-center justify-center">
          <Image
            src="/logo.png"
            alt="Dilshan Oil Mill"
            width={600}
            height={210}
            priority
            className={cn(
              "splash-logo relative h-auto select-none object-contain",
              "w-[240px]",
              "sm:w-[220px]",
              "lg:w-[200px]",
              "xl:w-[180px]",
              "2xl:w-[160px]",
            )}
            draggable={false}
          />
        </div>

        {/* Loading Text & Progress Animation */}
        <div className="flex flex-col items-center gap-3">
          <p className="splash-rise text-[11px] font-medium uppercase tracking-[0.32em] text-muted-foreground">
            {label}
          </p>

          <div className="h-1 w-24 overflow-hidden rounded-full bg-muted">
            <div className="splash-loader-fill h-full w-1/2 rounded-full bg-primary" />
          </div>
        </div>
      </div>
    </>
  );
}
