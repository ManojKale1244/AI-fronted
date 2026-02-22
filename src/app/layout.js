import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import PageShell from "@/components/PageShell";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ThemeProvider } from "@/theme/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "AgriAdvisor",
  description: "AI-powered crop residue alternative advisor",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <I18nProvider>
          <ThemeProvider>
            <PageShell>{children}</PageShell>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
