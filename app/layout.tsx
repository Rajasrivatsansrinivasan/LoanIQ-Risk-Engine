import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Credit Risk Scoring System",
  description: "Vercel-deployable credit risk scoring, portfolio analytics, explainable AI and stress testing dashboard."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="bg-orb" />
        {children}
      </body>
    </html>
  );
}
