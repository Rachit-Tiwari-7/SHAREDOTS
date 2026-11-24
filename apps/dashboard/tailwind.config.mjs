/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        silver: {
          50: "#F5F7FA",
          100: "#E8ECEF",
          200: "#D9DFE4",
          300: "#C2C7CC",
          400: "#9DA3A9",
          500: "#8A9096",
          600: "#6B7279",
          700: "#4B5158",
          800: "#363A3F",
          900: "#26292D",
          950: "#1A1C1F",
        },
        titanium: {
          800: "#32363B",
          850: "#26292D",
          900: "#1E2024",
          950: "#141618",
          pure: "#000000",
        },
      },
      keyframes: {
        metallicShine: {
          "0%": { transform: "translateX(-150%) skewX(-20deg)" },
          "100%": { transform: "translateX(250%) skewX(-20deg)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "1", filter: "drop-shadow(0 0 8px rgba(0, 0, 0, 0.4))" },
          "50%": { opacity: "0.6", filter: "drop-shadow(0 0 2px rgba(0, 0, 0, 0.1))" },
        },
        radarScan: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "metallic-shine": "metallicShine 3s infinite ease-in-out",
        "pulse-glow": "pulseGlow 2.5s infinite ease-in-out",
        "radar-scan": "radarScan 4s linear infinite",
      },
    },
  },
  plugins: [],
};
