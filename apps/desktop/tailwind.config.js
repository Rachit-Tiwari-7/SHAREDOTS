/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          850: "#131b2e",
          900: "#0c1220",
          950: "#080c14",
        },
      },
    },
  },
  plugins: [],
};
