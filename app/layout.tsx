import type { Metadata } from "next";
import "./globals.css";
import CookieConsent from "@/components/cookie-consent";

export const metadata: Metadata = {
 title: "Ginga PES Store | Projeto independente",
 description: "Consulte informações, requisitos, disponibilidade, suporte e políticas da Ginga PES Store.",
 robots: { index: true, follow: true },\n icons: { icon: "/ginga-pes-icon.svg", shortcut: "/ginga-pes-icon.svg", apple: "/ginga-pes-icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="pt-BR"><body>{children}<CookieConsent/></body></html>;
}
