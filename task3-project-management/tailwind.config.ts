import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: "#06090e",
        mint: "#6ee7b7",
      },
      fontFamily: {
        sans: ["var(--font-body)", "Arial", "sans-serif"],
        head: ["var(--font-head)", "var(--font-body)", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
