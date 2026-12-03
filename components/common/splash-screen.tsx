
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
          "relative isolate flex min-h-[45vh] w-full flex-col items-center justify-center gap-4 overflow-hidden bg-background px-4 py-10 sm:gap-5",
          fullScreen && "min-h-dvh",
          className,
        )}
      >
        {/* Animated Logo */}
        <div className="relative flex items-center justify-center">
          <Image
            src="/logo.png"
            alt="Dilshan Oil Mill"
            width={705}
            height={308}
            priority
            className={cn(
              "splash-logo relative h-auto w-[140px] select-none object-contain sm:w-[170px]",
            )}
            draggable={false}
          />
        </div>

        {/* Loading Text & Progress Animation */}
        <div className="flex flex-col items-center gap-2.5">
          <p className="splash-rise text-[10px] font-medium uppercase tracking-[0.24em] text-muted-foreground sm:text-[11px]">
            {label}
          </p>

          <div className="h-1 w-20 overflow-hidden rounded-full bg-muted sm:w-24">
            <div className="splash-loader-fill h-full w-1/2 rounded-full bg-primary" />
          </div>
        </div>
      </div>
    </>
  );
}
