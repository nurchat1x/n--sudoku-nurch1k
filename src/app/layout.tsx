import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Sans } from "next/font/google";
import { AppNav } from "@/components/AppNav";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Судоку",
  description: "Минималистичное приложение судоку",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className={`${dmSans.className} antialiased min-h-dvh`}>
        <AppNav />
        {children}
      </body>
    </html>
  );
}
