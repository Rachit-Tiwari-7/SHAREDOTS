/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        silver: {
          50: "#F8FAFC",
          100: "#F1F5F9",
          200: "#E2E8F0",
          300: "#CBD5E1",
          400: "#94A3B8",
          500: "#64748B",
          600: "#475569",
          700: "#334155",
          800: "#1E293B",
          900: "#0F172A",
        },
        onyx: {
          800: "#27272A",
          850: "#1E1E22",
          900: "#18181B",
          950: "#09090B",
          pure: "#000000",
        },
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(200%)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "1", filter: "drop-shadow(0 0 10px rgba(0, 0, 0, 0.4))" },
          "50%": { opacity: "0.6", filter: "drop-shadow(0 0 2px rgba(0, 0, 0, 0.1))" },
        },
        floatSubtle: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        ripple: {
          "0%": { transform: "scale(0.8)", opacity: "1" },
          "100%": { transform: "scale(2.2)", opacity: "0" },
        },
      },
      animation: {
        shimmer: "shimmer 2.2s infinite ease-in-out",
        "pulse-glow": "pulseGlow 2.5s infinite ease-in-out",
        "float-subtle": "floatSubtle 4s infinite ease-in-out",
        ripple: "ripple 2s infinite cubic-bezier(0, 0.2, 0.8, 1)",
      },
    },
  },
  plugins: [],
};
