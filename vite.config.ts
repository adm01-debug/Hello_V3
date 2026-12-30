import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Grupos de vendor que saem do chunk de entrada. Sem isso o entry fica com ~337 kB
// gzip (a meta do orcamento e 200 kB): react-dom, supabase, router e radix entravam
// todos no mesmo arquivo. Chunk de vendor tambem muda de hash so quando a versao do
// pacote muda, o que preserva o cache do navegador entre deploys do app.
const VENDOR_GROUPS: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(react|react-dom|scheduler)$/, "vendor-react"],
  [/^react-router(-dom)?$/, "vendor-router"],
  [/^@tanstack\//, "vendor-query"],
  [/^@supabase\//, "vendor-supabase"],
  [/^@radix-ui\//, "vendor-radix"],
  [/^@floating-ui\//, "vendor-radix"],
  [
    /^(react-remove-scroll(-bar)?|aria-hidden|use-callback-ref|use-sidecar|react-style-singleton|get-nonce)$/,
    "vendor-radix",
  ],
  [/^date-fns$/, "vendor-date"],
  [/^lucide-react$/, "vendor-icons"],
  // jspdf e html2canvas so entram na pagina de diagnostico de rede, por import
  // estatico do ExecutiveSummaryDialog. Quando sobrou um consumidor so, o bundler
  // passou a embutir os dois dentro do chunk da propria pagina (58 -> 183 kB gzip)
  // e estourou o orcamento. Grupo proprio segura eles fora dali.
  [/^jspdf$/, "vendor-jspdf"],
];

function vendorChunk(id: string): string | undefined {
  if (!id.includes("node_modules")) return undefined;
  // bun instala em cache aninhado: node_modules/.deno/<pkg>@<ver>/node_modules/<pkg>
  const pkg = id.match(
    /node_modules\/(?:\.deno\/[^/]+\/node_modules\/)?((?:@[^/]+\/)?[^/]+)/,
  )?.[1];
  if (!pkg) return undefined;
  for (const [pattern, group] of VENDOR_GROUPS) if (pattern.test(pkg)) return group;
  return undefined;
}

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
      rollupOptions: {
        output: {
          manualChunks: (id) => vendorChunk(id),
        },
      },
    },
  };
});
