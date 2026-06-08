import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Theme-aware: flip between light "paper/ink" and a warm dark inverse.
        paper: "var(--bg)",
        ink: "var(--fg)",
        // Constants for text sitting on bright accent colors (don't flip).
        cream: "#FBF3E3",
        coal: "#1E1A15",
        coral: "#EF5B47",
        teal: "#1B9C8F",
        sun: "#FFC53D",
        sky: "#4F95E0",
        grape: "#7C6BE0",
        mint: "#3DB082",
        rose: "#EE6E97",
        tangerine: "#F1872E",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        pop: "4px 4px 0 0 var(--fg)",
        "pop-lg": "7px 7px 0 0 var(--fg)",
        "pop-sm": "2px 2px 0 0 var(--fg)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};
export default config;
