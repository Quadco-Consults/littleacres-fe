import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Little Acres Farm Management",
    short_name: "Little Acres",
    description: "Farm management for Little Acres Ranch, Kuje, Abuja",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    theme_color: "#1F7A3A",
    background_color: "#F7F8F5",
    icons: [{ src: "/logo.png", sizes: "any", type: "image/png", purpose: "any" }],
  };
}
