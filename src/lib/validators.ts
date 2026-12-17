import { z } from "zod";
import {
  AVAILABILITIES,
  GENDERS,
  SPECIALTIES,
  STATUSES,
} from "@/lib/constants";
import { MOODS } from "@/lib/casting";

const emailField = z
  .email("Enter a valid email address")
  .max(254, "Email is too long");

const phoneField = z
  .string("Phone is required")
  .trim()
  .min(7, "Enter a valid phone number")
  .max(24, "Phone number is too long")
  .refine((value) => /^\+?[\d\s().-]+$/.test(value), {
    message: "Phone can only contain digits, spaces, + ( ) . and -",
  })
  .refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }, "Phone must have 7 to 15 digits");

const portfolioField = z
  .string()
  .trim()
  .max(500, "Portfolio URL is too long")
  .refine((value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Portfolio must be a valid http(s) URL");

const descriptionField = z
  .string("Description is required")
  .trim()
  .min(10, "Tell us a little more (at least 10 characters)")
  .max(1000, "Description must be 1000 characters or less");

const consentField = z
  .boolean()
  .refine((value) => value === true, "You must agree to have your data stored");

const driveLinkField = z
  .string()
  .trim()
  .max(500, "Video link is too long")
  .refine((value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      const host = url.host.toLowerCase();
      const path = url.pathname.toLowerCase();
      return (
        (url.protocol === "http:" || url.protocol === "https:") &&
        (host.includes("drive.google.com") ||
          path.includes("/file/d/") ||
          host.includes("googleusercontent.com"))
    );
    } catch {
      return false;
    }
  }, "Enter a valid Google Drive video link");

/** Form schema used by react-hook-form on the client. */
export const userFormSchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or less"),
  email: emailField,
  phone: phoneField,
  description: descriptionField,
  gender: z.enum(GENDERS, "Choose a gender"),
  age: z
    .number("Age is required")
    .int("Age must be a whole number")
    .min(16, "Age must be at least 16")
    .max(80, "Age must be 80 or less"),
  city: z
    .string("City is required")
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(80, "City must be 80 characters or less"),
  specialty: z.enum(SPECIALTIES, "Choose a specialty"),
  experienceYears: z
    .number("Experience must be a number")
    .int("Experience must be a whole number")
    .min(0, "Experience cannot be negative")
    .max(70, "Experience must be 70 years or less")
    .optional(),
  equipment: z.string().trim().max(300, "Equipment must be 300 characters or less"),
  portfolioUrl: portfolioField,
  availability: z.enum(AVAILABILITIES, "Choose your availability"),
  consent: consentField,

  // Casting submission: one chosen mood + one chosen script + one Google Drive public video link.
  segment: z.enum(MOODS, "Choose a mood category").optional(),
  scriptId: z
    .string("Choose a script")
    .trim()
    .min(1, "Choose a script")
    .max(60, "Script id is too long"),
  videoPublicLink: driveLinkField,
});

export type UserFormValues = z.infer<typeof userFormSchema>;

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null || value === undefined ? undefined : value;

/** Server schema for public submissions: coerces JSON input and adds the honeypot. */
export const publicUserCreateSchema = userFormSchema
  .extend({
    age: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number("Age is required")
        .int("Age must be a whole number")
        .min(16, "Age must be at least 16")
        .max(80, "Age must be 80 or less"),
    ),
    experienceYears: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number()
        .int("Experience must be a whole number")
        .min(0, "Experience cannot be negative")
        .max(70, "Experience must be 70 years or less")
        .optional(),
    ),
    portfolioUrl: z.preprocess(
      emptyToUndefined,
      portfolioField.optional(),
    ),
    equipment: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(300).optional(),
    ),
    consent: z.literal(true, "You must agree to have your data stored"),
    website: z.string().max(200).optional(),
  })
  .strict();

/** Admin create/update schema: adds admin-only fields. */
export const adminUserCreateSchema = userFormSchema
  .extend({
    age: z.coerce.number().int().min(16).max(80),
    experienceYears: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(0).max(70).optional(),
    ),
    equipment: z.preprocess(emptyToUndefined, z.string().trim().max(300).optional()),
    portfolioUrl: z.preprocess(emptyToUndefined, portfolioField.optional()),
    consent: z.literal(true),
    status: z.enum(STATUSES).optional(),
    adminNotes: z
      .string()
      .trim()
      .max(2000, "Notes must be 2000 characters or less")
      .optional(),
  });

export const adminUserUpdateSchema = adminUserCreateSchema.partial();

export const loginSchema = z.object({
  email: z.string().trim().max(254).pipe(emailField),
  password: z.string().min(1, "Password is required").max(200),
});

export const adminCreateSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: emailField,
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(200, "Password is too long"),
  userrole: z.enum(["superadmin", "admin"]).optional(),
});

export const bulkDeleteSchema = z.object({
  ids: z
    .array(z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id"))
    .min(1, "Select at least one user")
    .max(200, "Too many users at once"),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}

/** Map zod issues to `{ field: message }` for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}
