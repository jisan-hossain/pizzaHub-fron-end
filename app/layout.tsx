import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";

import "./globals.css";
import { Providers } from "@/components/providers";
import { cn } from "@/lib/utils";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: {
    default: "PizzaHub — Hot & Fresh Pizza Delivered to Your Door",
    template: "%s | PizzaHub",
  },
  description:
    "Discover local pizza restaurants, browse delicious menus and order hot, fresh pizza delivered to your door with PizzaHub.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans antialiased", geistSans.variable, geistMono.variable, outfit.variable)}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
