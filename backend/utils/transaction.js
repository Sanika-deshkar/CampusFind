import mongoose from "mongoose";

const isTransactionUnsupported = (err) => {
  if (!err) return false;
  const msg = String(err.message || "");
  return (
    err.code === 20 ||
    err.codeName === "IllegalOperation" ||
    msg.includes("Transaction numbers are only allowed on a replica set member or mongos") ||
    msg.includes("Replica set") ||
    msg.includes("transactions are not supported")
  );
};

/**
 * Executes `work(session)` inside a MongoDB transaction when supported (Atlas / replica set),
 * and gracefully falls back to `work(null)` on standalone local MongoDB instances.
 */
export const runWithOptionalTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return { result, usedTransaction: true };
  } catch (err) {
    if (isTransactionUnsupported(err)) {
      const result = await work(null);
      return { result, usedTransaction: false };
    }
    throw err;
  } finally {
    await session.endSession();
  }
};
