import bcrypt from "bcrypt";
import { Request, Response } from "express";
import { z } from "zod";
import { AuthedRequest, signToken } from "../middleware/auth";
import User, { IUser } from "../models/User";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const publicUser = (u: IUser) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
});

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = registerSchema.parse(req.body);

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    return res
      .status(409)
      .json({ success: false, message: "An account with this email already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  // Public sign-up can only ever create students. Admins come from the seed script.
  const user = await User.create({ name, email, passwordHash, role: "student" });

  res.status(201).json({
    success: true,
    token: signToken(user.id, user.role),
    user: publicUser(user),
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email: email.toLowerCase() });
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !ok) {
    return res
      .status(401)
      .json({ success: false, message: "Incorrect email or password" });
  }

  res.json({
    success: true,
    token: signToken(user.id, user.role),
    user: publicUser(user),
  });
};

export const me = async (req: AuthedRequest, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }
  res.json({ success: true, user: publicUser(user) });
};
