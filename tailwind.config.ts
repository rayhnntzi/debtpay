import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Exact sampled cute mascot palette from reference
        skycanvas: "#BCE5F7",
        skybright: "#73D4FF",
        lavender: "#A39BF7",
        meadow: {
          DEFAULT: "#8BAE36",
          light: "#BBDB6E",
          deep: "#5A791B",
        },
        warmorange: {
          DEFAULT: "#E26C2C",
          soft: "#FFF1E5",
        },
        ink: {
          DEFAULT: "#1F2226",
          soft: "#555B63",
          muted: "#6F7680",
        },
        surface: {
          DEFAULT: "#FFFDFB",
          creamCard: "#FFF8F5",
          warm: "#F7F4F1",
          pill: "#F3ECE6",
          tile: "#FFFBF7",
          cream: "#EAEAC4",
          creamSoft: "#FFF4E8",
          creamBorder: "#F3C7A3",
        },
        paid: {
          DEFAULT: "#8BAE36",
          dark: "#4E7418",
          deep: "#385610",
          ring: "#67D1FF",
          track: "#E7F0D3",
          soft: "#EEF6DF",
        },
        pending: {
          DEFAULT: "#A05514",
          soft: "#FFF3E0",
        },
        rejected: {
          DEFAULT: "#BA2D26",
          soft: "#FDECEB",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-fredoka)", "var(--font-plus-jakarta)", "sans-serif"],
      },
      borderRadius: {
        phone: "34px",
        shell: "30px",
        card: "22px",
        row: "20px",
      },
      boxShadow: {
        shell: "0 20px 50px rgba(31, 48, 66, 0.09), 0 1px 2px rgba(31, 48, 66, 0.04)",
        card: "0 8px 22px rgba(31, 48, 66, 0.07)",
        bubble: "0 6px 0 rgba(31, 68, 92, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
