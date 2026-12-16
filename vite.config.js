import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";
import { fileURLToPath } from "url";
import { buildCsp } from "./csp.js";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

// SEC-15: put the Content-Security-Policy in the HTML as a meta tag. The build
// gets a strict policy; the dev server also needs inline script and a
// websocket for Vite HMR.
function cspPlugin(dev, apiUrl) {
  return {
    name: "csp-meta",
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: {
            "http-equiv": "Content-Security-Policy",
            content: buildCsp({ dev, apiUrl }),
          },
          injectTo: "head-prepend",
        },
      ];
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiUrl = env.VITE_API_URL || "http://localhost:8000/api/v1";

  return {
  plugins: [vue(), cspPlugin(command === "serve", apiUrl)],
  resolve: {
    alias: {
      "@": resolve(rootDir, "src"),
      "@ecom/ui": resolve(rootDir, "src/ecom-ui"),
    },
    dedupe: ["@heroicons/vue", "lucide-vue-next", "vue", "vue-toastification", "date-fns"],
  },
  server: {
    port: 3001,
    proxy: { "/api": { target: "https://multi_functional_ecommerce_and_affiliate_platform_api.test", changeOrigin: true } },
  },
  };
});
