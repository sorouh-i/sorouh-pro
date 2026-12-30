import type { Metadata, Viewport } from "next";
import { Almarai, Inter } from "next/font/google";
import "./globals.css";
import { PreferencesProvider } from "@/lib/preferences-context";
import { LanguageBridge } from "@/components/i18n/LanguageBridge";
import Script from "next/script";

const almarai = Almarai({
  subsets: ["arabic"],
  display: "swap",
  weight: ["300", "400", "700", "800"],
  variable: "--font-arabic",
});

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-latin",
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://saas-fall.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "صروح الاستثمار | منصة إدارة المستثمرين والاستثمارات",
    template: "%s | صروح الاستثمار",
  },

  description:
    "نظام واحد يضع كل مستثمريك في لوحة تحكم واحدة: أضف الأرباح، وافق على السحب والإيداع، وكل طلب يمرّ بموافقتك مع سجل تدقيق دائم.",

  keywords: [
    "نظام إدارة مستثمرين",
    "برنامج إدارة علاقات المستثمرين",
    "بوابة مستثمر",
  ],

  openGraph: {
    siteName: "صروح الاستثمار",
    type: "website",
    locale: "ar_SA",
    title: "صروح الاستثمار | منصة إدارة المستثمرين والاستثمارات",
    description:
      "منصة احترافية لإدارة المستثمرين والاستثمارات وطلبات الإيداع والسحب ومتابعة العمليات المالية.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#07604B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${almarai.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="sorouh-theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"&&t!=="system")t="light";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.setAttribute("data-theme",d?"dark":"light");r.setAttribute("data-theme-preference",t);}catch(_){}})();`}
        </Script>
      </head>
      <body className="antialiased">
        <PreferencesProvider>
          {children}
          <LanguageBridge />
        </PreferencesProvider>
      </body>
    </html>
  );
}