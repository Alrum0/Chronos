import { z } from "zod";

const resetPasswordDTO = z.object({
  email: z.string().email(),
});

export default resetPasswordDTO;
