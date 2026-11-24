import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ginga PES Store | Jogo e Patch para PC",
  description: "Conheça o PES 2021 para PC e o Ginga PES Patch, com competições europeias e as Séries A, B, C e D do futebol brasileiro.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}