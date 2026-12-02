import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/Shell";

// En Amplify una pantalla pre-generada contesta con HTML completo también cuando Next pide solo el cambio de módulo,
// y el navegador recarga toda la web (se pierde lo ya cargado). Generadas en el servidor responden bien.
export const dynamic = "force-dynamic";

const sans = Instrument_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const head = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-head", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "CombustiControl · Vales de combustible", template: "%s · CombustiControl" },
  description: "Emisión, autorización, atención, facturación y anulación de vales de combustible, en un solo lugar.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf9f9" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1214" },
  ],
};

/** Aplica el tema guardado antes de pintar para evitar el parpadeo claro→oscuro. */
const TEMA = `try{var t=localStorage.getItem('tema');if(!t){t='light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${sans.variable} ${head.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
