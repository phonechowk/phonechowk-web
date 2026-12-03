import type { Config } from "tailwindcss";

// Colours come from CSS variables in app/globals.css so light and dark mode
// switch automatically (same palette as the landing page).
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: "media",
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        ink: "var(--text)",
        muted: "var(--muted)",
        line: "var(--line)",
        brand: "var(--brand)",
        soft: "var(--brand-soft)",
        link: "var(--link)",
      },
    },
  },
  plugins: [],
} satisfies Config;
