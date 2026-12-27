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
        // Exact sampled Koby reference palette
        skycanvas: "#CBE5FE",
        ink: {
          DEFAULT: "#18181A",
          soft: "#55575C",
          muted: "#74777E",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          warm: "#F6F5F6",
          pill: "#F1F2F7",
          tile: "#F9F9FB",
          cream: "#EAEAC4",
          creamSoft: "#FEFFF1",
          creamBorder: "#DFE1AE",
        },
        paid: {
          DEFAULT: "#4FB061",
          dark: "#237836",
          deep: "#1B602B",
          ring: "#BDD7C2",
          track: "#F3F1F2",
          soft: "#EBF7ED",
        },
        pending: {
          DEFAULT: "#9A5B00",
          soft: "#FFF4DC",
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
        shell: "0 20px 50px rgba(24, 24, 26, 0.08), 0 1px 2px rgba(24, 24, 26, 0.04)",
        card: "0 8px 24px rgba(24, 24, 26, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
