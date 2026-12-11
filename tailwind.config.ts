import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-space-grotesk)", "Space Grotesk", "sans-serif"],
        body: ["var(--font-dm-sans)", "DM Sans", "sans-serif"],
      },
      colors: {
        ink: {
          950: "#06070a",
          900: "#0a0c10",
          850: "#0d1016",
          800: "#11141b",
          700: "#1a1e28",
          600: "#242a37",
          500: "#313949",
        },
        frost: {
          100: "#e8ecf4",
          200: "#c3cad8",
          300: "#98a2b5",
          400: "#6b7690",
          500: "#4a5468",
        },
        accent: {
          300: "#7ea6ff",
          400: "#5b8def",
          500: "#3b74e0",
          600: "#2b5cc0",
          700: "#21489a",
        },
        status: {
          planning: "#8b93a7",
          active: "#5b8def",
          review: "#e0a13b",
          completed: "#3ecf8e",
          archived: "#5c6478",
        },
      },
      boxShadow: {
        glow: "0 0 40px rgba(59, 116, 224, 0.15)",
        card: "0 8px 30px rgba(0, 0, 0, 0.35)",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out both",
        "fade-up": "fadeUp 0.5s ease-out both",
        "pulse-slow": "pulse 4s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
