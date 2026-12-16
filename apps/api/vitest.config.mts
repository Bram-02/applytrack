import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      // Fast hashing in tests; production uses the default (10)
      BCRYPT_ROUNDS: "4",
      LOG_LEVEL: "silent",
    },
  },
});
