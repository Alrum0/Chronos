import { z } from "zod";

const getEventsDTO = z.object({
  calendarId: z.string().optional(),
  calendarIds: z.union([z.string(), z.array(z.string())]).optional(),
  startDate: z.optional(
    z.coerce.date({
      required_error: "startDate is required",
      invalid_type_error: "startDate must be a valid date",
    })
  ),
  endDate: z.optional(
    z.coerce.date({
      required_error: "endDate is required",
      invalid_type_error: "endDate must be a valid date",
    })
  ),
  type: z.optional(
    z.enum(["meeting", "task", "reminder"], {
      invalid_type_error: "type must be one of: meeting, task, reminder",
    })
  ),
  integrated: z.optional(z.literal("true")),
});

export default getEventsDTO;
