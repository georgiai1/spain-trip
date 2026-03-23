import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vamos! - Spanish Street Survival",
  description: "Learn Spanish for your Spain trip - Valentino, Jorge & Arturo's adventure",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="gradient-bg min-h-screen">
        <div className="min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
