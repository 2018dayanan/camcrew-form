import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { LOGO_PATH } from "@/lib/brand";

export const metadata: Metadata = {
  title: {
    default: "Cam Crew Manager",
    template: "%s · Cam Crew Manager",
  },
  description:
    "Apply to join our camera crew. Camera operators, videographers, drone pilots and editors welcome.",
  icons: { icon: LOGO_PATH, shortcut: LOGO_PATH, apple: LOGO_PATH },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d12" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh">
        {/* Runs before paint so the saved theme never flashes. */}
        <Script src="/theme.js" strategy="beforeInteractive" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
