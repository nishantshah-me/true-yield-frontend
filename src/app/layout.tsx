import type { Metadata } from "next";
import { Outfit, Raleway } from "next/font/google";

import { AuthProvider } from "@/components/auth-provider";
import { BlueprintProvider } from "@/components/blueprint-provider";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const raleway = Raleway({
  subsets: ["latin"],
  variable: "--font-raleway",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TrueYield OS — True Net Yield Operating System",
  description:
    "Post-cost, post-tax XIRR analytics, public FD Litmus Test, DCF intrinsic valuation, Mumbai real estate modeling, and private advisory portal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${raleway.variable}`}>
      <body className="min-h-screen bg-background text-foreground font-sans">
        <BlueprintProvider>
          <AuthProvider>{children}</AuthProvider>
        </BlueprintProvider>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
