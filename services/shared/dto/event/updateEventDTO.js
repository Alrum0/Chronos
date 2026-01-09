import { z } from "zod";

const recurringSchema = z
  .object({
    pattern: z
      .enum(["none", "daily", "weekly", "monthly", "yearly"], {
        invalid_type_error:
          "pattern must be one of: none, daily, weekly, monthly, yearly",
      })
      .optional(),
    interval: z
      .number({
        invalid_type_error: "interval must be a number",
      })
      .int()
      .nonnegative()
      .optional(),
    daysOfWeek: z
      .array(z.number().int().min(0).max(6), {
        invalid_type_error: "daysOfWeek must be an array of numbers (0-6)",
      })
      .optional(),
    startDate: z.coerce
      .date({
        invalid_type_error: "startDate must be a valid date",
      })
      .optional(),
    endDate: z.coerce
      .date({
        invalid_type_error: "endDate must be a valid date",
      })
      .optional(),
  })
  .optional();

const updateEventDTO = z.object({
  title: z
    .string({
      invalid_type_error: "title must be a string",
    })
    .min(1, { message: "title must be at least 1 character long" })
    .max(200, { message: "title must be at most 200 characters long" })
    .optional(),

  type: z
    .enum(["meeting", "task", "reminder", "event"], {
      invalid_type_error: "type must be one of: meeting, task, reminder, event",
    })
    .optional(),
  completed: z.optional(
    z.boolean({
      invalid_type_error: "completed must be a boolean",
    })
  ),
  calendarId: z
    .string({
      invalid_type_error: "calendarId must be a string",
    })
    .regex(/^[0-9a-fA-F]{24}$/, {
      message: "calendarId must be a valid 24-character hex string",
    })
    .optional(),
  description: z
    .string({
      required_error: "description is required",
      invalid_type_error: "description must be a string",
    })
    .min(1, { message: "description must be at least 1 character long" })
    .max(255, { message: "description must be at most 255 characters long" })
    .optional()
    .nullable()
    .or(z.literal("")),

  startDate: z.coerce
    .date({
      invalid_type_error: "start Date must be a valid date",
    })
    .optional(),
  endDate: z.coerce
    .date({
      invalid_type_error: "end Date must be a valid date",
    })
    .optional(),
  fullDay: z
    .boolean({
      invalid_type_error: "fullDay must be a boolean",
    })
    .optional(),

  color: z
    .string({
      invalid_type_error: "color must be a string",
    })
    .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, {
      message: "color must be a valid hex code (e.g., #FFF or #FFFFFF)",
    })
    .optional(),

  meetingLink: z
    .string({
      invalid_type_error: "meetingLink must be a string",
    })
    .url({ message: "meetingLink must be a valid URL" })
    .optional()
    .or(z.literal("")),

  reminders: z
    .array(
      z
        .number({
          invalid_type_error: "each reminder must be a number",
        })
        .int()
        .nonnegative({ message: "reminders must be non-negative integers" }),
      {
        invalid_type_error: "reminders must be an array",
      }
    )
    .optional(),

  recurring: recurringSchema,

  calendarIds: z
    .array(
      z
        .object({
          calendarId: z
            .string({
              invalid_type_error: "calendarId must be a string",
            })
            .regex(/^[0-9a-fA-F]{24}$/, {
              message: "calendarId must be a valid 24-character hex string",
            })
            .optional(),
          userId: z
            .string({
              invalid_type_error: "userId must be a string",
            })
            .regex(/^[0-9a-fA-F]{24}$/, {
              message: "userId must be a valid 24-character hex string",
            })
            .optional(),
          email: z
            .string({
              invalid_type_error: "email must be a string",
            })
            .email({ message: "email must be a valid email address" })
            .optional(),
          role: z
            .enum(["attendee", "editor", "organizer", "viewer"], {
              errorMap: () => ({
                message:
                  "role must be one of: attendee, editor, organizer, viewer",
              }),
            })
            .optional(),
        })
        .refine((data) => data.calendarId || data.userId || data.email, {
          message: "Either calendarId, userId, or email must be provided",
        }),
      {
        invalid_type_error:
          "calendarIds must be an array of participant objects",
      }
    )
    .optional(),
});

export default updateEventDTO;
