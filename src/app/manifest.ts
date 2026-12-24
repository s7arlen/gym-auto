import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Zeus Fitness — Gym Manager",
    short_name: "Zeus Fitness",
    description:
      "Mobile-first gym member registration, expiry reminders, payment tracking, and daily owner reports.",
    start_url: "/",
    display: "standalone",
    background_color: "#DEDCDC",
    theme_color: "#191D23",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
