import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
 title: "Ginga PES Store | PES 2021 + Patch para PC",
 description: "PES 2021 e Ginga PES Patch para PC. Consulte preços, requisitos, compatibilidade, instalação e formas de pagamento.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="pt-BR"><body>{children}</body></html>;
}