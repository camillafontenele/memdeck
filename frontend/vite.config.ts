import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { isLoopbackHost } from "./src/lib/api-origin.ts";

export default defineConfig(({ mode }) => {
  const frontendDir = fileURLToPath(new URL("./", import.meta.url));
  const env = loadEnv(mode, frontendDir, "VITE_");
  const apiAddress = env.VITE_API_URL || "http://localhost:3333";
  const apiUrl = URL.canParse(apiAddress) ? new URL(apiAddress) : null;
  const proxyLocalApi = apiUrl && isLoopbackHost(apiUrl.hostname) && /^https?:$/.test(apiUrl.protocol);

  return {
    plugins: [react(), tailwindcss()],

    optimizeDeps: {
      include: ["motion/react"],
    },

    server: {
      proxy: proxyLocalApi ? {
        "^/api(?:/|$)": {
          target: apiUrl.href,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api(?=\/|$)/, "") || "/",
        },
      } : undefined,
    },

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  };
});
