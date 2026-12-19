import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

import { pluginApiVercel } from "./dev/pluginApiVercel";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [clave, valor] of Object.entries(env)) {
    process.env[clave] ??= valor;
  }

  const authToken = env.SENTRY_AUTH_TOKEN ?? process.env.SENTRY_AUTH_TOKEN;

  return {
    plugins: [
      react(),
      pluginApiVercel(),
      sentryVitePlugin({
        org: "foo-yk",
        project: "oplesk-crud",
        authToken,
        disable: !authToken,
        release: {
          name: process.env.VERCEL_GIT_COMMIT_SHA,
          setCommits:
            process.env.VERCEL_ENV === "production"
              ? {
                  auto: true,
                  ignoreMissing: true,
                  ignoreEmpty: true,
                }
              : undefined,
        },
      }),
    ],
  };
});
