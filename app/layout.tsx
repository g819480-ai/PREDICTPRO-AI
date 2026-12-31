
import type { Metadata } from "next";
import "./globals.css";

const previewImage =
  "https://raw.githubusercontent.com/g819480-ai/PREDICTPRO-AI/main/public/7469E54D-BA05-4CEB-B8C8-8226F104F8EC.png";

export const metadata: Metadata = {
  metadataBase: new URL("https://predictpro-ai.onrender.com"),
  title: "PREDICTPRO AI | AI Football Intelligence",
  description:
    "Discover smarter football insights with PREDICTPRO AI. Upload your football screenshots and receive AI-powered predictions.",

  openGraph: {
    title: "PREDICTPRO AI | SEE THE GAME. THINK AHEAD.",
    description:
      "Your AI-powered football analysis and prediction platform.",
    url: "https://predictpro-ai.onrender.com",
    siteName: "PREDICTPRO AI",
    images: [
      {
        url: previewImage,
        width: 1200,
        height: 630,
        alt: "PREDICTPRO AI football intelligence",
      },
    ],
    locale: "en_GB",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "PREDICTPRO AI | SEE THE GAME. THINK AHEAD.",
    description: "AI-powered football intelligence and predictions.",
    images: [previewImage],
  },

  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
