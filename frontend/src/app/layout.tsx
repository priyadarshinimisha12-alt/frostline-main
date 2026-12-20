import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Providers from "@/components/layout/Providers";

export const metadata: Metadata = {
  title: {
    default: "FROSTLINE · Winter Infrastructure Intelligence",
    template: "%s · FROSTLINE",
  },
  description:
    "FROSTLINE helps communities and maintenance teams locate probable water distribution failures during winter. Evidence-based ranking for field inspection.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
