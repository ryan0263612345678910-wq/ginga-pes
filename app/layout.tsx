import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ginga PES | Central de Ativação",
  description: "Central oficial de ativação do instalador Ginga PES.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
