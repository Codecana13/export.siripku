import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { absoluteUrl, getSiteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Siripku Export — Freshwater Shrimp, Corydoras & Guppy Supplier from Indonesia",
    template: "%s | Siripku Export",
  },
  description:
    "Explore freshwater shrimp from our Neo Caridina and Caridina promotional list, alongside Corydoras and Guppies from Indonesia. Request current availability and a wholesale quote.",
  keywords: [
    "freshwater shrimp exporter",
    "Neo Caridina shrimp",
    "Caridina shrimp",
    "shrimp supplier Indonesia",
    "Corydoras exporter",
    "tropical fish exporter Indonesia",
    "guppy exporter",
    "aquarium fish supplier",
    "ornamental fish wholesale",
    "live fish export Indonesia",
    "Indonesian tropical fish exporter",
    "aquarium fish wholesale",
    "ornamental fish Indonesia",
  ],
  authors: [{ name: "Siripku Export" }],
  creator: "Siripku Export",
  publisher: "Siripku Export",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Siripku Export",
    title: "Siripku Export — Freshwater Shrimp, Corydoras & Guppy Supplier",
    description:
      "Freshwater shrimp from our Neo Caridina and Caridina promotional list, plus Corydoras and Guppies from Indonesia. Request availability and wholesale pricing.",
    images: [
      {
        url: "/images/og-cover.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Siripku Export - Premium Ornamental Fish from Indonesia",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Siripku Export — Shrimp, Corydoras & Guppies",
    description:
      "Explore our listed Neo Caridina and Caridina shrimp varieties, alongside Corydoras and Guppies. Contact us for current availability.",
    images: ["/images/og-cover.jpg"],
  },
  alternates: {
    canonical: siteUrl,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png", sizes: "707x707" },
    ],
    shortcut: "/favicon.ico",
    apple: "/logo.png",
  },
  verification: {
    google: [
      "Hf-hqnHsGNTfTs-KmBGQfCMuHiFoKfZcLbU3DRdWWAw",
      "yjNT-k_Zgr0wbMGH7UPIvta5A-Mk06RTosOGcOW_Hqw",
    ],
  },
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "Siripku Export",
    alternateName: "Siripku Indonesia",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/logo.png"),
      width: 707,
      height: 707,
    },
    image: absoluteUrl("/images/og-cover.jpg"),
    description:
      "Freshwater shrimp from the Neo Caridina and Caridina promotional list, alongside Corydoras and Guppies from Indonesia.",
    email: "export.siripku@gmail.com",
    telephone: "+62-896-5245-6206",
    address: {
      "@type": "PostalAddress",
      addressCountry: "ID",
      addressRegion: "West Java",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+62-896-5245-6206",
      email: "export.siripku@gmail.com",
      contactType: "sales",
      areaServed: "Worldwide",
      availableLanguage: ["English", "Indonesian"],
    },
    sameAs: [
      "https://instagram.com/siripkuexport",
      "https://facebook.com/siripkuexport",
      "https://youtube.com/@siripkuexport",
      "https://tiktok.com/@siripkuexport",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: "Siripku Export",
    url: siteUrl,
    inLanguage: "en",
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} h-full antialiased`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="min-h-full flex flex-col bg-[#0b1120] text-[#e2e8f0]">
        {children}
      </body>
    </html>
  );
}
