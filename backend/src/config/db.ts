import mongoose from "mongoose";
import { StartupFounder } from "../models/StartupFounder";
import { indianStartupsSeed } from "../data/indianStartupsSeed";

let memoryServer: { stop: () => Promise<boolean>; getUri: () => string } | null =
  null;

export async function connectDatabase(): Promise<{
  mode: "external" | "memory";
}> {
  const configuredUri = process.env.MONGODB_URI?.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri);
    await seedFoundersIfEmpty();
    return { mode: "external" };
  }

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const server = await MongoMemoryServer.create({
    instance: { dbName: "coldemail_india" },
  });
  memoryServer = server;
  const uri = server.getUri();
  await mongoose.connect(uri);
  await seedFoundersIfEmpty();
  return { mode: "memory" };
}

async function seedFoundersIfEmpty(): Promise<void> {
  const count = await StartupFounder.countDocuments();
  if (count > 0) return;

  await StartupFounder.insertMany(
    indianStartupsSeed.map((item) => ({
      ...item,
      mxVerified: false,
      mxRecords: [],
      verificationStatus: "pattern_only",
    }))
  );
  console.log(`Seeded ${indianStartupsSeed.length} Indian startup founders.`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
