import type { Metadata } from "next";
import "./globals.css";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://classicasp.com.br";
const DEFAULT_DESCRIPTION =
  "Sua agenda de música clássica em São Paulo. Concertos, recitais e óperas nos melhores palcos do estado.";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Clássica SP",
    template: "%s | Clássica SP",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "música clássica",
    "concertos São Paulo",
    "ópera",
    "orquestra",
    "recital",
    "Sala São Paulo",
    "OSESP",
    "Teatro Municipal",
    "agenda cultural",
  ],
  authors: [{ name: "Clássica SP" }],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    alternateLocale: "en_US",
    url: APP_URL,
    siteName: "Clássica SP",
    title: "Clássica SP",
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "Clássica SP — Música Clássica em São Paulo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Clássica SP",
    description: DEFAULT_DESCRIPTION,
    images: ["/og-default.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
