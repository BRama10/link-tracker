import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Link Tracker",
  description: "Self-hosted URL click analytics",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
