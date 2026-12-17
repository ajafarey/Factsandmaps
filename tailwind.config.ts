import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: "#FDFBF7",
          100: "#FAF5EB",
          200: "#F2E8D5",
          300: "#E4D3B5",
        },
        ink: {
          900: "#1B1917",
          700: "#44403C",
          500: "#78716C",
        },
        terracotta: {
          400: "#E87A56",
          500: "#D95D39",
          600: "#BD4827",
        },
        atlas: {
          50: "#EEF6F6",
          100: "#D4E9E8",
          500: "#247371",
          600: "#1B5B5A",
          800: "#123D3C",
        },
        gold: {
          400: "#E0B44E",
          500: "#C8962E",
          600: "#A5791D",
        },
      },
      fontFamily: {
        serif: ['"Fraunces"', "Georgia", "Cambria", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        card: "0 14px 36px -14px rgba(27, 25, 23, 0.14), 0 4px 12px -4px rgba(27, 25, 23, 0.06)",
        "card-hover": "0 20px 44px -14px rgba(27, 25, 23, 0.18), 0 6px 16px -4px rgba(27, 25, 23, 0.08)",
        drawer: "0 -16px 48px -12px rgba(27, 25, 23, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
