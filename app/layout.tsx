import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GoSilk Travel — Ipak yo‘li bo‘ylab sayohat",
  description: "Samarqand, Buxoro, Xiva va O‘zbekiston bo‘ylab sizga mos sayohatlar. GoSilk Travel bilan yo‘nalish, turar joy va transportni birga rejalashtiring.",
  openGraph: { images: [{ url: "/images/gosilk-logo-preview.png", width: 1200, height: 289, alt: "GoSilk Travel — Tour agency by Anvar" }] },
  icons: {
    icon: { url: "/favicon.svg?v=2", type: "image/svg+xml", sizes: "any" },
    shortcut: { url: "/favicon.svg?v=2", type: "image/svg+xml" },
    apple: { url: "/images/gosilk-apple-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz">
      <body className="antialiased">{children}</body>
    </html>
  );
}
