import type { Metadata } from "next";
import "./globals.css";
import "./ginga-redesign.css";
import "./ginga-sports.css";
import CookieConsent from "@/components/cookie-consent";
import SiteTheme from "@/components/site-theme";

export const metadata: Metadata = {
 title: "Ginga Patch 2K27",
 description: "Ginga Patch 2K27 — loja, downloads, compatibilidade e suporte.",
 robots: { index: true, follow: true },
 icons: { icon: "/site-icon", shortcut: "/site-icon", apple: "/site-icon" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="pt-BR"><body><SiteTheme/>{children}<CookieConsent/></body></html>;
}
