import { z, ZodType } from "zod";
import { BadRequestError } from "./errors";

export function validateData<S extends ZodType>(
  data: unknown,
  schema: S
): z.infer<S> {
  const result = schema.safeParse(data);

  if (!result.success) {
    const message = result.error.issues
      .map(issue => issue.message)
      .join(", ");

    throw new BadRequestError(`Validation error: ${message}`);
  }

  return result.data;
}


export const emailSchema = z
  .string()
  .email({ message: "Invalid email format" });

export const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters" })
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    { message: "Password must contain uppercase, lowercase, and numbers" }
  );

export const usernameSchema = z
  .string()
  .min(3)
  .max(30)
  .regex(/^[a-zA-Z0-9]+$/, {
    message: "Username must be alphanumeric",
  });

export const platformNameSchema = z
  .string()
  .min(2)
  .max(100);

export const ratingSchema = z
  .number()
  .min(1)
  .max(5);

export const contentSchema = z
  .string()
  .max(5000);
