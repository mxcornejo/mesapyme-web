import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";


export const metadata: Metadata = {
  title: "MesaPyme · Portal de soporte",
  description: "Registra solicitudes de soporte y sigue su atención hasta el cierre.",
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
