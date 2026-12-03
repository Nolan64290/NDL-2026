import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { CopilotWidget } from "@/inventions/copilote/components/copilot-widget";

export const metadata: Metadata = {
  title: "Musée Pau'liakov",
  description: "Un musée numérique des inventions passées et futures.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <SiteHeader />
        {children}
        <CopilotWidget />
      </body>
    </html>
  );
}
