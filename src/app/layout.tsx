import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "LabFormat AI — Engineering Lab Report & Citation Auto-Formatter",
  description:
    "Turn raw laboratory observations, code and graphs into professionally formatted IEEE, ACM and APA lab reports, complete with verified citations and Word/PDF export.",
  applicationName: "LabFormat AI",
  keywords: [
    "lab report formatter",
    "IEEE citation generator",
    "APA formatting",
    "ACM formatting",
    "engineering students",
    "Crossref DOI",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] antialiased">{children}</body>
    </html>
  );
}
