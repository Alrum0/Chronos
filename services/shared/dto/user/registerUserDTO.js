import { z } from "zod";

const registerUserDTO = z
  .object({
    login: z.string(),
    fullName: z.string(),
    email: z.string().email(),
    password: z.string().min(6),
    confirmPassword: z.string(),
    country: z.string(),
    timezone: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export default registerUserDTO;
