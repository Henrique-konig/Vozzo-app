import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vozzo — idiomas do zero ao avançado",
    short_name: "Vozzo",
    description: "Lições diárias, revisão inteligente e prova semanal com nível CEFR.",
    start_url: "/learn",
    display: "standalone",
    background_color: "#16131f",
    theme_color: "#6d4aff",
    lang: "pt-BR",
    categories: ["education"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Lição diária", url: "/daily", icons: [{ src: "/icons/192", sizes: "192x192" }] },
      { name: "Revisão", url: "/practice", icons: [{ src: "/icons/192", sizes: "192x192" }] },
    ],
  };
}
