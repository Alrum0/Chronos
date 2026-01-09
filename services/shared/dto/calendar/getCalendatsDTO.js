import { z } from "zod";

const getCalendarsDTO = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
  userId: z.string().optional(),
});

export default getCalendarsDTO;
