import animate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"] },
      colors: {
        // "leaf" es el color principal (café; el nombre viene de la primera paleta) y "orange" el acento.
        leaf: { DEFAULT: "#3e2519", soft: "#f1eeea", line: "#ddd5cd", muted: "#735d50" },
        orange: { DEFAULT: "#f28c38", dark: "#a34a08", soft: "#fdebdb" },
      },
    },
  },
  plugins: [animate],
}
