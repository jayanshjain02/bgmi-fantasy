import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // During dev, forward /api calls to the Express backend
      "/api": {
        target:      "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
});
