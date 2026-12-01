import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The Firebase SDK is one lazy chunk (~170 kB gzip) loaded after first paint.
  build: { chunkSizeWarningLimit: 700 },
});
