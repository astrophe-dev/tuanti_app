import { defineConfig, loadEnv } from "vite";
import { catalogue } from "./scripts/content.ts";
import { readFileSync } from "node:fs";
import { filename } from "./packages/voice/files.ts";
export default defineConfig(({ command, mode }) => {
  const key = loadEnv(mode, process.cwd(), "VITE_").VITE_CLERK_PUBLISHABLE_KEY;
  if (key && !key.startsWith(mode === "production" ? "pk_live_" : "pk_test_"))
    throw Error("Clerk instance does not match build mode");
  const { deck, clips, wordClips, lineClips } = catalogue();
  return {
    publicDir: command === "build" ? false : "public",
    define: { __DECK__: JSON.stringify(deck) },
    plugins: [
      {
        name: "clerk-public-config",
        transformIndexHtml() {
          return [
            {
              tag: "meta",
              attrs: { name: "clerk-public", content: key || "" },
              injectTo: "head",
            },
          ];
        },
      },
      {
        name: "approved-clips",
        apply: "build",
      generateBundle() {
        for (const id of clips)
          for (const n of [1, 2]) {
            const fileName = `audio/${n}/${filename(id)}`;
            this.emitFile({
              type: "asset",
              fileName,
              source: readFileSync(`content/voice/${n}/${filename(id)}`),
            });
          }
        for (const clip of [...wordClips, ...lineClips])
          this.emitFile({
            type: "asset",
            fileName: `audio/${clip}`,
            source: readFileSync(`content/voice/${clip}`),
          });
      },
      },
    ],
    build: {
      emptyOutDir: false,
      outDir: mode === "production" ? "dist/tuanti/release" : "dist/tuanti/dev",
      reportCompressedSize: false,
      sourcemap: false,
      rollupOptions: {
        output: {
          chunkFileNames: (chunk) =>
            chunk.name === "Account"
              ? "assets/[name]-[hash].js"
              : "private/[name]-[hash].js",
        },
      },
    },
  };
});
