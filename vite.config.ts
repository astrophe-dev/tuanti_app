import { defineConfig, loadEnv } from "vite";
import { catalogue } from "./scripts/content.ts";
import { readFileSync } from "node:fs";
export default defineConfig(({ command, mode }) => {
  const key = loadEnv(mode, process.cwd(), "VITE_").VITE_CLERK_PUBLISHABLE_KEY;
  if (key && !key.startsWith(mode === "production" ? "pk_live_" : "pk_test_"))
    throw Error("Clerk instance does not match build mode");
  const { deck, clips } = catalogue();
  return {
    publicDir: command === "build" ? false : "public",
    define: { __DECK__: JSON.stringify(deck) },
    plugins: [
      {
        name: "approved-clips",
        apply: "build",
        generateBundle() {
          for (const id of clips)
            for (const n of [1, 2]) {
              const fileName = `audio/${n}/${id}.opus`;
              this.emitFile({
                type: "asset",
                fileName,
                source: readFileSync(`public/${fileName}`),
              });
            }
        },
      },
    ],
    build: {
      emptyOutDir: false,
      outDir: mode === "production" ? "dist/arcade/release" : "dist/arcade/dev",
      reportCompressedSize: false,
      sourcemap: false,
    },
  };
});
