import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "FINANZIA · Finanzas en pareja" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CO">
      <body>{children}</body>
    </html>
  );
}
