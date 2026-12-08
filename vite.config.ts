import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// https://vitejs.dev/config/
export default defineConfig(async ({ mode }) => {
  // `lovable-tagger` e devDependency e so roda em desenvolvimento: carregar sob demanda
  // evita que o build de producao (sem devDependencies) dependa dele (etapa 298).
  const tagger =
    mode === "development" ? (await import("lovable-tagger")).componentTagger() : false;

  return {
    // SPA: qualquer rota profunda (ex.: /history) cai no index.html, tanto no dev
    // quanto no `vite preview` (appType dentro de `preview` nao tem efeito).
    appType: "spa",
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [react(), tagger].filter(Boolean),
    resolve: {
      alias: {
        "@": resolve(__dirname, "./src"),
      },
    },
    build: {
      target: "es2020",
      cssCodeSplit: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 900,
    },
  };
});
