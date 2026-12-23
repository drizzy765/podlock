import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Podlock",
    short_name: "Podlock",
    description: "Non-custodial USDC and USDT escrow on NEAR. Funds release when delivery is proven.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0C0B",
    theme_color: "#0B0C0B",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
