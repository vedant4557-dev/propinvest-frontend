import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap", // L-3: prevent FOUT
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "PropInvest AI — Real Estate Investment Analyzer",
    template: "%s | PropInvest AI",
  },
  description:
    "AI-powered real estate investment analyzer for Indian investors. Calculate IRR, NPV, Monte Carlo simulations, India tax treatment, and deal scoring — free.",
  keywords: [
    "real estate investment India",
    "property IRR calculator",
    "rental yield calculator",
    "LTCG tax calculator India",
    "real estate analysis",
  ],
  authors: [{ name: "PropInvest AI" }],
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    title: "PropInvest AI — Real Estate Investment Analyzer",
    description: "Calculate IRR, Monte Carlo, India tax analysis for property investments.",
    siteName: "PropInvest AI",
  },
  twitter: {
    card: "summary",
    title: "PropInvest AI",
    description: "Real estate investment analysis for Indian investors.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
