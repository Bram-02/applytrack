import { z } from "zod";

/** Trims and lower-cases before validating, so "  Bram@Mail.com " and "bram@mail.com" are one account. */
const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Invalid email address"));

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email,
  // bcrypt only uses the first 72 bytes, so longer passwords are rejected instead of silently cut
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(72),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
