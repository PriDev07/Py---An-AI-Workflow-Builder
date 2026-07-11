import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Attribution } from "@/components/Attribution";
import "./globals.css";

export const metadata: Metadata = {
  title: "Py — Galaxy.ai Workflow Builder Clone",
  description: "A production-quality LLM workflow builder",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="h-full bg-white text-zinc-900 antialiased">
        <body className="min-h-full flex flex-col selection:bg-purple-600 selection:text-white" style={{ background: "#f5f5f5", color: "#111" }}>
          <Attribution />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
