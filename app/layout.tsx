import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

// Sustituto de Basiersquare (ver DESIGN.md): geométrica, pesos 400 y 500.
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500"], display: "swap", variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "MesaPyme · Portal de soporte",
  description: "Registra solicitudes de soporte y sigue su atención hasta el cierre.",
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
