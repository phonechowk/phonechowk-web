import "./globals.css";
import type { Metadata, Viewport } from "next";
import NavTracker from "@/components/NavTracker";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { hasSupabase } from "@/lib/supabase";
import { t } from "@/lib/strings";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  ),
  title: { default: t.meta.title, template: "%s | PhoneChowk" },
  description: t.meta.description,
  icons: { icon: "/favicon.svg", apple: "/favicon-180-apple-touch.png" },
  openGraph: {
    title: t.meta.title,
    description: "Real shops. Real phones. Visit and buy with trust.",
    images: ["/og-image.png"],
    type: "website",
  },
  twitter: { card: "summary" },
  // Demo data must never be indexed by Google. Real data (Supabase connected) is indexed.
  robots: hasSupabase ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  // The phone's top bar (and bottom bar in the installed app) takes the page colour, light or dark.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#14181f" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-bg text-ink antialiased">
        <NavTracker />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
