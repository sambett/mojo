/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The app is served from https://sambett.github.io/mojo/, so every asset path starts with /mojo/.
// Override with BASE=/ for local previews if needed.
export default defineConfig({
  base: process.env.BASE ?? "/mojo/",
  plugins: [react()],
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
