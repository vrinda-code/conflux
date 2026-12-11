import { Request, Response } from "express";
import { z } from "zod";
import { askAssistant } from "../services/chatService";

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(1000),
      })
    )
    .min(1)
    .max(30),
});

export const chat = async (req: Request, res: Response) => {
  const { messages } = chatSchema.parse(req.body);

  // Keep only recent turns, and make sure the conversation starts and ends with the user.
  let recent = messages.slice(-10);
  while (recent.length && recent[0].role !== "user") recent = recent.slice(1);
  if (!recent.length || recent[recent.length - 1].role !== "user") {
    return res
      .status(400)
      .json({ success: false, message: "The last message must be from the user" });
  }

  const result = await askAssistant(recent);
  res.json({ success: true, ...result });
};
