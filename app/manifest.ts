import type { MetadataRoute } from "next";

// Lets a phone install PhoneChowk to the home screen and open it full screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PhoneChowk",
    short_name: "PhoneChowk",
    description: "Used phones from verified local shops. Message the shop on WhatsApp, then visit and check.",
    start_url: "/phones",
    scope: "/",
    display: "standalone",
    background_color: "#14181f",
    theme_color: "#FF8A3D",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
