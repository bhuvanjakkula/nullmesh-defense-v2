import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NULLMESH DEFENSE v2 — Quantum-Safe Disruption-Tolerant Command Platform",
  description:
    "Autonomous, Distributed, Quantum-Safe, Multi-Domain, Disruption-Tolerant Communications & Formal CDT Coordination Engine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased tactical-grid selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
