import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "صروح الاستثمار — منصة إدارة الاستثمارات",
    short_name: "صروح الاستثمار",
    description: "منصة احترافية لإدارة المستثمرين والاستثمارات والعمليات المالية.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5F5F5",
    theme_color: "#07604B",
    dir: "rtl",
    lang: "ar",
    categories: ["finance", "business", "productivity"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
    ]
  };
}