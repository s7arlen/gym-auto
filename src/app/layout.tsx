import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { GymStoreProvider } from "@/components/GymStoreProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-jakarta",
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#DEDCDC" },
    { media: "(prefers-color-scheme: dark)", color: "#191D23" },
  ],
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('zeus_fitness_theme_v1');
    var root = document.documentElement;
    if (saved === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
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
      className={plusJakarta.variable}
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
