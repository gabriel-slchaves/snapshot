import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Napse Creative Studio",
  description: "Transforme o site de uma empresa em uma proposta de identidade visual e presença digital com IA."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
