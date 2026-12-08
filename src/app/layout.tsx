import type { Metadata, Viewport } from "next";
import { Inter_Tight, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({ subsets: ["latin"], weight: ["200", "300", "400", "500", "800"], variable: "--font-intertight", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Radar Ilmu Saham — Platform Ilmu & Data Saham Langsung MYX & US",
  description:
    "32 pelajaran saham A–Z, 33 kad Pusat Ilmu, monitor saham langsung Bursa Malaysia & US, kalkulator lot, Fibonacci dan jurnal dagangan — dalam Bahasa Melayu.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
    { media: "(prefers-color-scheme: light)", color: "#F8F7F3" },
  ],
};

// Apply the saved skin before first paint to avoid a flash.
const skinScript = `try{var s=localStorage.getItem('ris-skin');if(s==='light'||s==='dark')document.documentElement.dataset.skin=s;}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ms" data-skin="light" className={`${interTight.variable} ${jakarta.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: skinScript }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
