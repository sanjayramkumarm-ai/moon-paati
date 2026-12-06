import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./database/connect.js";
import { logger } from "./logger.js";

async function main() {
  try {
    await connectDatabase();
    logger.info("MongoDB connected");
  } catch (error) {
    logger.error({ err: error }, "Could not connect to MongoDB. Check MONGODB_URI and your Atlas IP allow list.");
    process.exit(1);
  }

  createApp().listen(env.API_PORT, () => logger.info({ port: env.API_PORT }, "MOON PAATI API listening"));
}

void main();
