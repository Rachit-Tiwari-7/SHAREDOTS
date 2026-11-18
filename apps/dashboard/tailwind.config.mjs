/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#070b14",
          900: "#0c1220",
          850: "#11192c",
          800: "#162038",
        },
      },
    },
  },
  plugins: [],
};
