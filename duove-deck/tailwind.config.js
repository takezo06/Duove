/** @type {import('tailwindcss').Config} */
// The app's Tailwind setup (frontend/tailwind.config.js), so its components look identical here.
// Content includes the app files the deck imports, or their classes would be purged.
export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../frontend/src/components/Card.tsx",
    "../frontend/src/components/flowers/*.tsx",
    "../frontend/src/lib/cravingCategories.ts",
  ],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};
