// Bundles server.ts into dist/server.cjs (cross-platform; avoids shell-specific quoting).
import { build } from "esbuild";

await build({
  entryPoints: ["server.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  packages: "external",
  sourcemap: true,
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: "dist/server.cjs",
});
console.log("server bundled → dist/server.cjs");
