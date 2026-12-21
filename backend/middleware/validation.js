import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

const validateObjectId = (req, _res, next) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid resource id", 400));
  }
  return next();
};

const isString = (value) => typeof value === "string";

const isOptionalString = (value) => value === undefined || typeof value === "string";

export { validateObjectId, isString, isOptionalString };
