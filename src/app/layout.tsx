import type { Metadata } from "next";
import { Spectral, Source_Serif_4, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Display serif — used for site names, page headings, the kind of
// character-heavy serif you'd find lettered on an old topographic survey
// sheet. Used with restraint: headings only, never body copy.
const spectral = Spectral({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

// Body serif — readable at small sizes, pairs with Spectral without
// competing with it.
const sourceSerif = Source_Serif_4({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Utility mono — coordinates, year ranges, tag slugs, admin tables. Gives
// numeric/technical content a "field ledger" feel.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Sites of Kurdistan",
  description: "An archaeological map of Kurdistan",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spectral.variable} ${sourceSerif.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

