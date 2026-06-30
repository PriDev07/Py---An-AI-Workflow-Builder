import { defineConfig } from "@trigger.dev/sdk/v3";
import { prismaExtension } from "@trigger.dev/build/extensions/prisma";
import { aptGet } from "@trigger.dev/build/extensions/core";

export default defineConfig({
  project: "proj_falcgnzherwxdsfctmkv",
  runtime: "node-22",
  logLevel: "log",
  dirs: ["./src/trigger"],
  maxDuration: 3600, // global max duration in seconds
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 2,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10000,
      factor: 2,
      randomize: true,
    },
  },
  build: {
    extensions: [
      {
        name: "generate-prisma-prebuild",
        onBuildStart: async (context: any) => {
          console.log("Running prisma generate in pre-build phase...");
          try {
            const { execSync } = await import("child_process");
            execSync("npx prisma generate", { stdio: "inherit" });
          } catch (error) {
            console.error("Prisma generate failed:", error);
            throw error;
          }
        },
      },
      prismaExtension({
        schema: "prisma/schema.prisma",
        mode: "legacy",
      }),
      aptGet({
        packages: ["ffmpeg"],
      }),
    ],
  },
});
