import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import { Attribution } from "@/components/Attribution";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const body = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Py — Visual AI workflow builder",
  description:
    "Wire Gemini, image and input nodes together on a canvas, run the whole graph in parallel, and keep a trace of every run.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col selection:bg-violet-600 selection:text-white">
          <Attribution />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
