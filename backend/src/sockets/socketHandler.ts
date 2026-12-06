import { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { corsOriginValidator } from "../config/cors";

let io: SocketIOServer | null = null;

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOriginValidator,
      methods: ["GET", "POST", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.emit("system:connected", {
      message: "Connected to ColdEmail India real-time engine",
      timestamp: new Date().toISOString(),
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function emitSocketEvent(event: string, payload: unknown): void {
  if (io) {
    io.emit(event, payload);
  }
}
