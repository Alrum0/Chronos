import { z } from "zod";

const updateCalendarDTO = z.object({
  id: z.string({ message: "Calendar ID is required" }),
  title: z.string({ message: "Title must be a string" }).optional(),
  description: z.string({ message: "Description must be a string" }).optional(),
  color: z
    .string({ message: "Color must be a string" })
    .regex(/^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/, {
      message: "Color must be a valid hex code (e.g., #FFF or #FFFFFF)",
    })
    .optional(),
  public: z
    .enum(["private", "public"], {
      errorMap: () => ({
        message: "Public must be one of: private, public",
      }),
    })
    .optional(),
  userIds: z
    .array(
      z
        .object({
          userId: z
            .string({ message: "User ID must be a string" })
            .regex(/^[0-9a-fA-F]{24}$/, {
              message: "User ID must be a valid 24-character hex string",
            }),
          action: z.enum(["add", "remove", "update"], {
            errorMap: () => ({
              message: "Action must be one of: add, remove, update",
            }),
          }),
          role: z
            .enum(["organizer", "attendee", "viewer"], {
              errorMap: () => ({
                message: "Role must be one of: organizer, attendee, viewer",
              }),
            })
            .optional(),
        })
        .superRefine((val, ctx) => {
          if ((val.action === "add" || val.action === "update") && !val.role) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Role is required when action is 'add' or 'update'",
              path: ["role"],
            });
          }
        }),
      { message: "userIds must be an array of user objects" }
    )
    .optional()
    .superRefine((userIds, ctx) => {
      if (!userIds) return;
      const seen = new Set();
      for (let i = 0; i < userIds.length; i++) {
        const userId = userIds[i].userId;
        if (seen.has(userId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "User IDs must be unique",
            path: [i, "userId"],
          });
        } else {
          seen.add(userId);
        }
      }
    }),
  source: z.string({ message: "Source must be a string" }).optional(),
});

export default updateCalendarDTO;
