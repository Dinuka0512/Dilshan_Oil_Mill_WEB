"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { LoadingScreen } from "@/components/common/loading-screen";
import { ThemeToggle } from "@/components/common/theme-toggle";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/firebase/auth-provider";

function authErrorMessage(error: unknown) {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/missing-password":
      return "Enter your password.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact the administrator.";
    case "auth/operation-not-allowed":
      return "Email and password sign-in is not enabled for this project yet.";
    case "auth/configuration-not-found":
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid":
      return "Firebase Authentication is not configured for this project yet.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Authentication.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return "Something went wrong. Please try again.";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  if (loading || user) {
    return <LoadingScreen label="Opening your dashboard…" />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await signInWithEmail(email.trim(), password);
      router.replace("/");
    } catch (authError) {
      setError(authErrorMessage(authError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-muted/40 p-4 sm:p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,var(--brand-soft),transparent_60%)]"
      />

      <div className="absolute top-3 right-3 z-10 sm:top-4 sm:right-4">
        <ThemeToggle className="bg-background/70 backdrop-blur" />
      </div>

      <div className="relative w-full max-w-[360px]">
        <Card className="gap-0 [--card-spacing:0rem]">
          <CardContent className="p-4 min-[380px]:p-5 sm:p-7">
            <BrandLogo
              priority
              className="mx-auto max-w-[160px] sm:max-w-[180px]"
            />

            <div className="mt-4 sm:mt-5">
              <h1 className="text-xl font-bold tracking-tight">Sign in</h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Enter your email and password to access the dashboard.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-4 space-y-3.5 sm:mt-5"
              aria-busy={submitting}
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="owner@dilshanoilmill.lk"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-10 pl-9"
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <LockKeyhole
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-10 pr-10 pl-9"
                    disabled={submitting}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    disabled={submitting}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
              </div>

              {error ? (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Sign-in failed</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              <Button
                type="submit"
                className="h-10 w-full"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>
            </form>

            <p className="mt-4 border-t pt-4 text-center text-[11px] text-muted-foreground sm:text-xs">
              Accounts are managed by the mill administrator. Contact them if
              you need access.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
