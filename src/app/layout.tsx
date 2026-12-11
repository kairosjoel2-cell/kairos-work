import type { Metadata } from "next";
import { Space_Grotesk, DM_Sans } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KAIROS Workspace — Premium productivity environment",
    template: "%s · KAIROS Workspace",
  },
  description:
    "KAIROS Workspace is a premium digital workspace for individuals, creators, developers and small teams to manage projects, tasks and productivity.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-screen bg-base-950 font-sans text-ink-100 antialiased">
        {children}
      </body>
    </html>
  );
}
