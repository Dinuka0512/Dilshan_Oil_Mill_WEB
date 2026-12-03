import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";

import { FirebaseAnalytics } from "@/components/firebase-analytics";
import { AuthProvider } from "@/lib/firebase/auth-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dilshan Oil Mill",
  description: "Business dashboard for Dilshan Oil Mill",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <FirebaseAnalytics />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
