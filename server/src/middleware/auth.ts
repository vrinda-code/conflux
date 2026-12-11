import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import User, { Role } from "../models/User";

export interface AuthedRequest extends Request {
  user?: { id: string; role: Role };
}

export const signToken = (id: string, role: Role) =>
  jwt.sign({ id, role }, env.jwtSecret, { expiresIn: "7d" });

export const requireAuth = async (
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: "Please sign in" });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as { id: string };
    // Read the role from the database so demoted/deleted users lose access immediately.
    const user = await User.findById(payload.id).select("role");
    if (!user) {
      return res.status(401).json({ success: false, message: "Account not found" });
    }
    req.user = { id: user.id, role: user.role };
    next();
  } catch {
    res.status(401).json({ success: false, message: "Session expired, sign in again" });
  }
};

export const requireAdmin = (
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admins only" });
  }
  next();
};
