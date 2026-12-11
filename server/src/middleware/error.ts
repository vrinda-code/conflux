import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export const notFound = (_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
};

// Express 5 forwards rejected async handlers here automatically.
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: err.issues[0]?.message ?? "Invalid input",
    });
  }

  const mongoErr = err as { name?: string; code?: number };
  if (mongoErr.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid id" });
  }
  if (mongoErr.code === 11000) {
    return res.status(409).json({ success: false, message: "Already exists" });
  }

  console.error(err);
  res.status(500).json({ success: false, message: "Something went wrong" });
};
