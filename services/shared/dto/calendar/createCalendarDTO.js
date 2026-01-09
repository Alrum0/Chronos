import { z } from "zod";

const createCalendarDTO = z.object({
  title: z
    .string({
      required_error: "title is required",
      invalid_type_error: "title must be a string",
    })
    .min(1, { message: "title must be at least 1 character long" })
    .max(100, { message: "title must be at most 100 characters long" }),
  description: z
    .string()
    .max(500, { message: "description must be at most 500 characters long" })
    .optional(),
  color: z
    .string({
      required_error: "color is required",
      invalid_type_error: "color must be a string",
    })
    .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, {
      message: "color must be a valid hex code (e.g., #FFF or #FFFFFF)",
    })
    .optional(),
  userIds: z
    .array(
      z
        .string({
          required_error: "userId is required",
          invalid_type_error: "userId must be a string",
        })
        .regex(/^[0-9a-fA-F]{24}$/, {
          message: "Each user ID must be a valid 24-character hex string",
        }),
      {
        required_error: "userIds is required",
        invalid_type_error: "userIds must be an array",
      }
    )
    .optional(),
  public: z
    .enum(["private", "public"], {
      required_error: "public is required",
      invalid_type_error: "public must be either 'private' or 'public'",
    })
    .optional(),
  workspace: z
    .boolean({
      invalid_type_error: "workspace must be a boolean",
    })
    .optional(),
});

export default createCalendarDTO;
