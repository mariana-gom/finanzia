import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "Laboratorio financiero · FINANZIA" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="es-CO"><body>{children}</body></html>;
}
