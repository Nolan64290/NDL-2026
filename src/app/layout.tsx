import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";


export const metadata: Metadata = {
  title: "Musée Pau'liakov",
  description: "Un musée numérique des inventions passées et futures.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <head>
        <link rel="stylesheet" href="/fonts/museum.css" />
      </head>
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
