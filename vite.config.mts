import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "preserve-classifier-assets",
      generateBundle() {
        for (const fileName of ["model.js", "spam.js"]) {
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(fileName),
          });
        }
      },
    },
  ],
  build: { cssMinify: false },
  test: { environment: "jsdom", include: ["src/**/*.test.{ts,tsx}"] },
});
