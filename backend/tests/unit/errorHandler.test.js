import { describe, expect, it, vi } from "vitest";
import AppError from "../../utils/AppError.js";
import errorHandler from "../../middleware/errorHandler.js";

const makeRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status: vi.fn(function (code) {
      this.statusCode = code;
      return this;
    }),
    json: vi.fn(function (payload) {
      this.body = payload;
      return this;
    })
  };
  return res;
};

describe("errorHandler middleware", () => {
  it("formats AppError instances with details", () => {
    const res = makeRes();
    errorHandler(new AppError("Forbidden", 403, { reason: "role" }), {}, res, () => {});
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ error: { message: "Forbidden", details: { reason: "role" } } });
  });

  it("maps malformed JSON SyntaxError to 400", () => {
    const err = new SyntaxError("Unexpected token");
    err.status = 400;
    err.body = "{";
    const res = makeRes();
    errorHandler(err, {}, res, () => {});
    expect(res.statusCode).toBe(400);
    expect(res.body.error.message).toBe("Invalid JSON payload");
  });

  it("maps entity.too.large to 413", () => {
    const res = makeRes();
    errorHandler({ type: "entity.too.large" }, {}, res, () => {});
    expect(res.statusCode).toBe(413);
  });

  it("maps Mongoose ValidationError and CastError to 400", () => {
    const validationRes = makeRes();
    errorHandler(
      { name: "ValidationError", errors: { title: { path: "title", message: "Required" } } },
      {},
      validationRes,
      () => {}
    );
    expect(validationRes.statusCode).toBe(400);
    expect(validationRes.body.error.details).toEqual([{ field: "title", message: "Required" }]);

    const castRes = makeRes();
    errorHandler({ name: "CastError", path: "title" }, {}, castRes, () => {});
    expect(castRes.statusCode).toBe(400);
    expect(castRes.body.error.message).toContain("title");
  });

  it("maps duplicate key 11000 to 409", () => {
    const res = makeRes();
    errorHandler({ code: 11000 }, {}, res, () => {});
    expect(res.statusCode).toBe(409);
  });

  it("maps MongoNetworkError to 503 and JWT errors to 401", () => {
    const dbRes = makeRes();
    errorHandler({ name: "MongoNetworkError", message: "down" }, {}, dbRes, () => {});
    expect(dbRes.statusCode).toBe(503);

    const jwtRes = makeRes();
    errorHandler({ name: "TokenExpiredError" }, {}, jwtRes, () => {});
    expect(jwtRes.statusCode).toBe(401);
  });

  it("hides internal details on unexpected 500 errors", () => {
    const res = makeRes();
    errorHandler(new Error("secret stack info"), {}, res, () => {});
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: { message: "Internal server error" } });
  });
});
