import { z } from "zod";

const confirmUserDTO = z.object({
  userId: z.string(),
  token: z.string(),
});

export default confirmUserDTO;
