import path from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: path.dirname(fileURLToPath(import.meta.url)),
});

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/out/**",
      "**/public/thumbnails/**",
      "../render/**",
      "../../packages/templates/src/font-assets/**",
      "../../packages/templates/src/metrics/**",
      "../../scripts/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
];
