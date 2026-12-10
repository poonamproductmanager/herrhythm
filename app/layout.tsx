import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HerRhythm · Understand the weather within",
  description:
    "A private cycle companion that shows where you are in your cycle today, what your hormones are typically doing, and why you might feel the way you do.",
  applicationName: "HerRhythm",
  appleWebApp: { capable: true, title: "HerRhythm", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF5EF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
