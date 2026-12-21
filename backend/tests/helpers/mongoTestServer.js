import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on("error", reject);
  });

const findMongodBinary = () => {
  if (process.env.MONGOD_PATH && fs.existsSync(process.env.MONGOD_PATH)) {
    return process.env.MONGOD_PATH;
  }
  const winDefault = "C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe";
  if (fs.existsSync(winDefault)) return winDefault;
  return "mongod";
};

const waitForMongo = async (uri, timeoutMs = 15000) => {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const conn = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 1000 }).asPromise();
      await conn.close();
      return;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw lastErr || new Error("Timed out waiting for MongoDB");
};

export const startTestDatabase = async () => {
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
    return { uri: process.env.TEST_MONGO_URI, stop: () => mongoose.disconnect() };
  }

  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), "campusfind-test-db-"));
  const port = await getFreePort();
  const mongodBin = findMongodBinary();
  const child = spawn(
    mongodBin,
    ["--dbpath", dbPath, "--port", String(port), "--bind_ip", "127.0.0.1", "--replSet", "rs0", "--quiet"],
    { stdio: "ignore" }
  );

  const directUri = `mongodb://127.0.0.1:${port}/campusfind_test?directConnection=true`;
  await waitForMongo(directUri);

  // Initialize single-node replica set so real multi-document transactions run in tests.
  const initConn = await mongoose.createConnection(directUri).asPromise();
  try {
    await initConn.db.admin().command({
      replSetInitiate: { _id: "rs0", members: [{ _id: 0, host: `127.0.0.1:${port}` }] }
    });
  } catch (err) {
    if (!String(err.message).includes("already initialized")) throw err;
  }

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const status = await initConn.db.admin().command({ hello: 1 });
    if (status.isWritablePrimary) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  await initConn.close();

  const uri = `mongodb://127.0.0.1:${port}/campusfind_test?replicaSet=rs0`;
  await mongoose.connect(uri);

  const stop = async () => {
    await mongoose.disconnect();
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      child.once("exit", resolve);
      setTimeout(resolve, 3000);
    });
    fs.rmSync(dbPath, { recursive: true, force: true });
  };

  return { uri, stop };
};

export const clearDatabase = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};
