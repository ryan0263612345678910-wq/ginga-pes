import type { Metadata } from "next";
import "./globals.css";
import CookieConsent from "@/components/cookie-consent";
import SiteTheme from "@/components/site-theme";

export const metadata: Metadata = {
 title: "Ginga PES Store | Projeto independente",
 description: "Consulte informações, requisitos, disponibilidade, suporte e políticas da Ginga PES Store.",
 robots: { index: true, follow: true },
 icons: { icon: "/site-icon", shortcut: "/site-icon", apple: "/site-icon" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="pt-BR"><body><SiteTheme/>{children}<CookieConsent/></body></html>;
}
