import type { Metadata, Viewport } from "next";
// v2.0: IBM Plex replaces Geist
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// v2.0: new title and description. No team or school credit in the metadata
export const metadata: Metadata = {
  title: "LabBuddy 2.0",
  description:
    "Plan a lab with your partner. One shared checklist, task split and deadline list. No account needed.",
  openGraph: {
    title: "LabBuddy 2.0",
    description: "One shared checklist, task split and deadline list for lab partners.",
    type: "website",
  },
};

// v2.0: browser bar color follows the new white page (v1.0 was indigo)
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}
    >
      {/* v2.0: removed bg-slate-900 so the tokens in globals.css apply */}
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
