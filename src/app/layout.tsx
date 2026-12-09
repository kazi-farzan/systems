import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

// Self-hosted by Next.js at build time: no request to Google from visitors' browsers.
// Rubik is a variable font, so every weight (400-900) comes from one file.
const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s · Systems",
    default: "Systems · Farzan Kazi",
  },
  description:
    "Sketch a client's system, swap the pieces, and see tradeoffs, costs and starter files. Plus live demo dashboards on a real Postgres database.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${rubik.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* Keyboard users can jump straight past the header. */}
        <a
          href="#main"
          className="sr-only border-3 border-ink bg-yellow px-4 py-2 font-bold focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <ToastProvider>
          <Header />
          {/* Full width; pages use <Container> for a centered column, the builder doesn't. */}
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
        </ToastProvider>
      </body>
    </html>
  );
}
