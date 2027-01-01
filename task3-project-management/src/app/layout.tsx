import "./globals.css";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/Toast";
import SocketProvider from "@/components/SocketProvider";
const bodyFont = Inter({ subsets: ["latin"], variable: "--font-body" });
const headFont = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-head" });

export const metadata: Metadata = { title: "TaskNest" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${bodyFont.variable} ${headFont.variable}`}>
      <body className="min-h-screen bg-ink font-sans text-slate-200 antialiased"><ToastProvider><SocketProvider>{children}</SocketProvider></ToastProvider></body>
    </html>
  );
}
