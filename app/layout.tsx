import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";

import "./globals.css";
import "./pages/pages.css";

import { ThemeProvider } from "@/components/theme-provider";

export const metadata: Metadata = {
  title: "Happy Hot",
  icons: {
    icon: [
      { url: "/icons/happy-hot-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/happy-hot-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/happy-hot-192.png",
    apple: [{ url: "/icons/happy-hot-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Happy Hot",
    statusBarStyle: "black-translucent",
  },
  description: "Clique e venha ver a surpresa que preparei para você!",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ThemeProvider
        >
          {children}
          <Analytics />
        </ThemeProvider>

        {process.env.NODE_ENV === "production" && (
          <>
            {/* Pixel UTMify */}
            <Script
              src="https://cdn.utmify.com.br/scripts/utms/latest.js"
              data-utmify-prevent-xcod-sck
              data-utmify-prevent-subids
              strategy="afterInteractive"
            />

            {/* Pixel Facebook UTMify */}
            <Script id="utmify-pixel" strategy="afterInteractive">
              {`
                window.pixelId = "6a188c0cb627b7f5c25cfc59";

                var a = document.createElement("script");
                a.setAttribute("async", "");
                a.setAttribute("defer", "");
                a.setAttribute(
                  "src",
                  "https://cdn.utmify.com.br/scripts/pixel/pixel.js"
                );

                document.head.appendChild(a);
              `}
            </Script>
            <Script id="back-redirect" strategy="afterInteractive">
              {`
                const link = 'https://meubackredirect.com.br/url/back1';
                const redirectUrl = new URL(link);
                const currentParams = new URLSearchParams(window.location.search);

                currentParams.forEach((value, key) => {
                  redirectUrl.searchParams.set(key, value);
                });

                history.pushState({}, '', location.href);
                history.pushState({}, '', location.href);
                history.pushState({}, '', location.href);

                window.addEventListener('popstate', () => {
                  window.location.href = redirectUrl.toString();
                });
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
