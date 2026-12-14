export const GENDERS = ["male", "female", "other"] as const;
export const SPECIALTIES = [
  "photographer",
  "videographer",
  "drone",
  "editor",
  "other",
] as const;
export const AVAILABILITIES = ["full-time", "part-time", "freelance"] as const;
export const STATUSES = ["new", "shortlisted", "rejected", "hired"] as const;

export type Gender = (typeof GENDERS)[number];
export type Specialty = (typeof SPECIALTIES)[number];
export type Availability = (typeof AVAILABILITIES)[number];
export type UserStatus = (typeof STATUSES)[number];
