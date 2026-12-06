import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { corsOriginValidator } from "./config/cors";
import { initSocketIO } from "./sockets/socketHandler";
import apiRouter from "./routes/api";
import authRouter from "./routes/auth";

const PORT = Number(process.env.PORT || 5000);

async function bootstrap() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(cors({ origin: corsOriginValidator, credentials: true }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/", (_req, res) => {
    res.json({
      name: "ColdEmail India API",
      status: "running",
      docs: "/api/health",
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/api", apiRouter);

  const server = http.createServer(app);
  initSocketIO(server);

  const dbInfo = await connectDatabase();
  console.log(`MongoDB connected (${dbInfo.mode} mode)`);

  server.listen(PORT, () => {
    console.log(`API & Socket.IO server listening on port ${PORT}`);
  });

  const shutdown = async () => {
    console.log("Shutting down server...");
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap().catch((err) => {
  console.error("Failed to start backend:", err);
  process.exit(1);
});
