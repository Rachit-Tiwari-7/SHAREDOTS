import tailwindcssAnimate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        sidebar: {
          DEFAULT: "var(--sidebar-background)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
        shost: {
          dark: "#0F1113",
          darker: "#0A0B0D",
          sidebar: "#111315",
          lime: "#B9F046",
          limeHover: "#A5DF35",
          accentForest: "#153026",
          accentForestHover: "#1E3F33",
          bgLight: "#F2F4F7",
          panelLight: "#FFFFFF",
          borderLight: "#E4E7EC",
          borderDark: "#1F2328",
          textMuted: "#858D9D",
          textDark: "#101828",
        },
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
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        metallicShine: {
          "0%": { transform: "translateX(-150%) skewX(-20deg)" },
          "100%": { transform: "translateX(250%) skewX(-20deg)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "1", filter: "drop-shadow(0 0 8px rgba(185, 240, 70, 0.4))" },
          "50%": { opacity: "0.6", filter: "drop-shadow(0 0 2px rgba(185, 240, 70, 0.1))" },
        },
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "caret-blink": {
          "0%, 70%, 100%": { opacity: "1" },
          "20%, 50%": { opacity: "0" },
        },
      },
      animation: {
        "metallic-shine": "metallicShine 3s infinite ease-in-out",
        "pulse-glow": "pulseGlow 2.5s infinite ease-in-out",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "caret-blink": "caret-blink 1.25s ease-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
