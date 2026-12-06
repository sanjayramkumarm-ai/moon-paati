import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./logger.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { playerRouter } from "./modules/player/player.routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "32kb" }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  app.get("/health", (_request, response) =>
    response.status(200).json({ status: "ok", service: "moon-paati-api", timestamp: new Date().toISOString() })
  );

  app.use("/api/auth", authRouter);
  app.use("/api/player", playerRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
