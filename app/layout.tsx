import type { Metadata, Viewport } from "next";
import { Manrope, DM_Sans, Fira_Code, Fira_Sans } from "next/font/google";
import "./globals.css";
import "./blog.css";
import Script from "next/script";
import MobileStickyAd from "@/components/ads/MobileStickyAd";
import AdsScripts from "@/components/ads/AdsScripts";
import ConsentedScripts from "@/components/ads/ConsentedScripts";
import CookieConsent from "@/components/CookieConsent";
import Footer from "@/components/Footer";
import SiteChrome from "@/components/SiteChrome";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-syne",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const firaCode = Fira_Code({
  subsets: ["latin"],
  variable: "--font-fira-code",
  display: "swap",
});

const firaSans = Fira_Sans({
  subsets: ["latin"],
  variable: "--font-fira-sans",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL('https://mareagora.com.br'),
  title: `MaréAgora — Tábua de Marés ${new Date().getFullYear()}`,
  description: "Horários e alturas das marés com dados oficiais da Marinha do Brasil. Previsão de ondas e vento em tempo real.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MaréAgora",
  },
  // Sem `alternates` global: hreflang é declarado por página. Um valor aqui
  // era herdado por páginas sem `alternates` próprio (/sobre, /contato,
  // /termos etc.) e apontava a versão "pt" delas para a home, gerando
  // conflito de hreflang. A home já declara o seu em app/page.tsx.
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: a home marca data-retomar aqui antes da hidratação (RetomarPraia).
    <html lang="pt-BR" suppressHydrationWarning className={`${manrope.variable} ${dmSans.variable} ${firaCode.variable} ${firaSans.variable}`}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />

        {/* Performance Preconnects */}
        {process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' && (
          <>
            <link rel="preconnect" href="https://pagead2.googlesyndication.com" crossOrigin="anonymous" />
            <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
          </>
        )}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* Google AdSense */}
        <meta name="google-adsense-account" content="ca-pub-2920008879492175" />
        <meta name="google-site-verification" content="sHCQQ9fcGrzTM7k2FVoiEiBczB8Z4peDcz1k3Pnx6G8" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-title" content="MareAgora" />
        {/* AdSense carrega sempre via <AdsScripts /> (nao-personalizado ate consentimento).
            GA4 e Clarity carregam via <ConsentedScripts /> apos consentimento LGPD */}
        <Script id="register-sw" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js');
              });
            }
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': 'https://mareagora.com.br/#website',
              name: 'MaréAgora',
              alternateName: ['Maré Agora', 'Mare Agora', 'MareAgora'],
              url: 'https://mareagora.com.br',
            })
          }}
        />
      </head>
      <body className="font-dm-sans">
        <SiteChrome>
          <div className="bg-waves">
            <svg viewBox="0 0 1440 120" preserveAspectRatio="none" fill="rgba(56,201,240,.6)">
              <path className="wave-path-1" d="M0,60 C180,100 360,20 540,60 C720,100 900,20 1080,60 C1260,100 1350,40 1440,60 L1440,120 L0,120Z"/>
            </svg>
            <svg viewBox="0 0 1440 120" preserveAspectRatio="none" fill="rgba(14,127,190,.5)">
              <path className="wave-path-2" d="M0,80 C200,40 400,100 600,80 C800,60 1000,110 1200,80 C1320,65 1380,85 1440,80 L1440,120 L0,120Z"/>
            </svg>
          </div>
        </SiteChrome>
        <div className="flex flex-col min-h-screen" id="site-shell">
          <div className="flex-grow">
            {children}
          </div>
          <SiteChrome>
            <Footer />
          </SiteChrome>
        </div>

        <SiteChrome>
          <MobileStickyAd />
          <AdsScripts />
          <ConsentedScripts />
          <CookieConsent />
        </SiteChrome>
      </body>
    </html>
  );
}
