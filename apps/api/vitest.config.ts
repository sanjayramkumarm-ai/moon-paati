import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
      MONGODB_URI: "mongodb://127.0.0.1:27017/unused-in-tests",
      JWT_SECRET: "test-secret-test-secret-test-secret-123456",
      CLIENT_ORIGIN: "http://localhost:3000",
    },
    testTimeout: 30000,
    hookTimeout: 180000,
  },
});
