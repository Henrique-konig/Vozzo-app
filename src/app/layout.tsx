import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const display = Bricolage_Grotesque({ variable: "--font-display-face", subsets: ["latin"], weight: ["500", "700", "800"] });
const body = Geist({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Vozzo — aprenda inglês e alemão do zero ao avançado", template: "%s · Vozzo" },
  description: "Lições diárias curtas, prova semanal com nível CEFR, mapa da sua memória e foco nos erros típicos de brasileiros. Sem vidas, sem bloqueios.",
  applicationName: "Vozzo",
  appleWebApp: { capable: true, title: "Vozzo", statusBarStyle: "default" },
  icons: { icon: "/icons/192", apple: "/icons/apple" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9fe" },
    { media: "(prefers-color-scheme: dark)", color: "#16131f" },
  ],
};

// Sets the theme class before paint (no flash). Choice saved in localStorage by ThemeToggle.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
