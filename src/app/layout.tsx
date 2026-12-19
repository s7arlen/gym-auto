import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { GymStoreProvider } from "@/components/GymStoreProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "Zeus Fitness — Gym Manager",
  description:
    "Mobile-first gym automation dashboard for member entry, expiry reminders, payments, and daily owner reports.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Zeus Fitness",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1E3A8A",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('zeus_fitness_theme_v1');
    if (saved === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${outfit.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider>
          <GymStoreProvider>
            <AppShell>{children}</AppShell>
          </GymStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
