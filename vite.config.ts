import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/jadwal-ibadah/",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Jadwal Ibadah Keluarga",
        short_name: "Jadwal Ibadah",
        description: "Jadwal salat dan pengingat ibadah harian.",
        theme_color: "#17382d",
        background_color: "#f3f6f0",
        display: "standalone",
        orientation: "any",
        start_url: "/jadwal-ibadah/",
        scope: "/jadwal-ibadah/",
        icons: [
          { src: "pwa-192.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
          { src: "pwa-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any" }
        ]
      },
      workbox: {
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        globPatterns: ["**/*.{js,css,html,svg,ico,png,woff2}"],
        navigateFallback: "index.html"
      }
    })
  ]
});
