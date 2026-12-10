import type { Metadata } from "next";
import { Archivo, Inter, Nunito } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-body" });
const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-display",
  axes: ["wdth"],
});
const nunito = Nunito({ subsets: ["latin"], variable: "--font-round" });

export const metadata: Metadata = {
  title: {
    default: "Tradewithbitbay | Invest in global markets",
    template: "%s | Tradewithbitbay",
  },
  description:
    "Invest in global markets, crypto and stocks in one place with Tradewithbitbay.",
};

// Applies the saved theme before first paint to avoid a flash.
const themeScript = `try{if(localStorage.getItem("twb-theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${archivo.variable} ${nunito.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
