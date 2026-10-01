/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Paleta pensada para um app educacional infantil/juvenil:
        // cores vivas, mas com bom contraste para legibilidade.
        primaria: "#5B5FEF",
        secundaria: "#FFB84C",
        sucesso: "#3DCB7A",
        erro: "#F25C5C",
      },
    },
  },
  plugins: [],
};
