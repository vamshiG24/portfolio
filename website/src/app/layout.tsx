import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gowni Vamshi — Engineering with intent",
  description: "Full-stack and AI systems engineer. Explore Gowni Vamshi's projects, IIT Madras research, and the thinking behind secure backends and reliable AI.",
  openGraph: {
    title: "Gowni Vamshi — Engineering with intent",
    description: "Secure backends. Reliable AI. Interfaces with real craft.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark light" />
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('gv-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){}" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
