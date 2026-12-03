import { SplashScreen } from "@/components/common/splash-screen";

type LoadingScreenProps = {
  label?: string;
  fullScreen?: boolean;
};

export function LoadingScreen({
  label = "Loading…",
  fullScreen = true,
}: LoadingScreenProps) {
  return <SplashScreen label={label} fullScreen={fullScreen} />;
}
