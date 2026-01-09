import { z } from "zod";

const updateUserDTO = z.object({
  fullName: z.string().min(3).optional(),
  login: z.string().min(3).optional(),
  photo: z.instanceof(Buffer).optional(),
  country: z.string().optional(),
  timezone: z.string().optional(),
});

export default updateUserDTO;
