import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Happy Hot",
    short_name: "Happy Hot",
    description: "Acesse o conteúdo exclusivo da Happy Hot.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0d0a0f",
    theme_color: "#0d0a0f",
    icons: [
      {
        src: "/icons/happy-hot-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/happy-hot-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
