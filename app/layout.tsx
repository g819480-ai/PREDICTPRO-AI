
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PredictPro AI | Smart Sports Analysis",
  description:
    "Upload betting screenshots and receive AI-powered sports analysis and predictions.",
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
