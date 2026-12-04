import { defineConfig } from "vite";

export default defineConfig({
  // rutas relativas: sirve igual para la APK y para la versión web (iPhone / navegador)
  base: "./",
  define: { __BUILD__: JSON.stringify(process.env.GITHUB_RUN_NUMBER || "0") },
  build: { outDir: "dist", target: "es2020", chunkSizeWarningLimit: 2000 },
  server: { host: true },
});
