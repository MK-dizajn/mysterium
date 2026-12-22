import type { Metadata } from "next";
import { Dancing_Script, Geist, Geist_Mono, Patrick_Hand, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Rukopis pátrača (SIL Open Font License, uložené v projekte cez next/font). */
const patrickHand = Patrick_Hand({
  variable: "--font-handwriting",
  weight: "400",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

/** Pátračova poznámka na rube fotografie (SIL Open Font License, uložené v projekte cez next/font). */
const dancingScript = Dancing_Script({
  variable: "--font-back-note",
  weight: ["600"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

/** Titulky vo videách – písmo s pätkami (SIL Open Font License, uložené v projekte cez next/font). */
const sourceSerif = Source_Serif_4({
  variable: "--font-story-serif",
  weight: ["500"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Mysterium Bratislava",
  description: "Objav tajomstvá starého Prešporka.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning iba na <html>: prehliadač alebo aplikácia v telefóne
    // pridáva vlastné atribúty (napríklad __gcrremoteframetoken), ktoré v kóde nie sú.
    <html
      lang="sk"
      className={`${geistSans.variable} ${geistMono.variable} ${patrickHand.variable} ${sourceSerif.variable} ${dancingScript.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
