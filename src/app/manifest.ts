import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Zeus Fitness — Gym Manager",
    short_name: "Zeus Fitness",
    description:
      "Mobile-first gym member registration, expiry reminders, payment tracking, and daily owner reports.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F7FB",
    theme_color: "#1E3A8A",
  };
}
