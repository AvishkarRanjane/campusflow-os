import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CampusFlow OS — Institutional Operating System",
    short_name: "CampusFlow",
    description:
      "Installable desktop management & mobile companion app for Teachers, Students, Verified Parents, Office Desks, Principals, and Admins.",
    start_url: "/mobile",
    display: "standalone",
    background_color: "#FAFAF7",
    theme_color: "#0F4C5C",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
