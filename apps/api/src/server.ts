import { createApp } from "./app";
import { config } from "./config";
import { logger } from "./lib/logger";
import { checkDatabase, prisma } from "./lib/prisma";
import { createPrismaApplicationRepository } from "./modules/applications/prisma-application.repository";
import { createPrismaUserRepository } from "./modules/users/prisma-user.repository";

const app = createApp({
  checkDatabase,
  users: createPrismaUserRepository(prisma),
  applications: createPrismaApplicationRepository(prisma),
});

const server = app.listen(config.PORT, () => {
  logger.info(`ApplyTrack API listening on http://localhost:${config.PORT} (${config.NODE_ENV})`);
});

function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down gracefully`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // Force exit if connections do not close in time
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
