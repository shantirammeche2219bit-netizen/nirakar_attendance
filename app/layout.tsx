import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NIRAKAR ATTENDANCE",
  description: "Attendance management for NIRAKAR teams.",
  icons: {
    icon: "/brand-seal.png",
    shortcut: "/brand-seal.png",
    apple: "/brand-seal.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
