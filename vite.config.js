import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "public",
    emptyOutDir: false,
    lib: {
      entry: "src/main.js",
      name: "CLGameBundle",
      formats: ["iife"],
      fileName: () => "main.js",
    },
  },
});
