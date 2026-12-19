import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { viteSingleFile } from "vite-plugin-singlefile";

// The deck builds to one self-contained file (dist/index.html) that opens offline with a double-click.
// It imports the app's own components and logo from ../frontend, so `dedupe` makes those files use
// this project's React and icons instead of frontend/node_modules (two Reacts would break hooks).
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: "./",
  resolve: {
    alias: {
      // the app's source and public folder: components and the logo come straight from there
      "@app": fileURLToPath(new URL("../frontend/src", import.meta.url)),
      "@app-public": fileURLToPath(new URL("../frontend/public", import.meta.url)),
    },
    dedupe: ["react", "react-dom", "lucide-react"],
  },
  server: { port: 5299, fs: { allow: [".."] } },
  build: { assetsInlineLimit: 100_000_000 },
});
