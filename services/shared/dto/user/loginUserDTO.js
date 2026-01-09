import { z } from "zod";

const loginUserDTO = z.object({
  login: z.union([
    z.string().email(),
    z
      .string()
      .regex(/^[a-zA-Z0-9]+$/)
      .min(3)
      .max(30),
  ]),
  password: z.string().min(6),
});

export default loginUserDTO;
