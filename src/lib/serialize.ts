import type { IUser } from "@/models/User";
import type { Mood } from "@/lib/casting";

interface UserRow {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  description: string;
  gender: string;
  age: number;
  city: string;
  specialty: string;
  experienceYears?: number | null;
  equipment?: string | null;
  portfolioUrl?: string | null;
  availability: string;
  status: string;
  adminNotes?: string | null;
  consent: boolean;

  segment?: string | null;
  scriptId?: string | null;
  videoPublicLink?: string | null;

  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  gender: string;
  age: number;
  city: string;
  specialty: string;
  experienceYears: number | null;
  equipment: string;
  portfolioUrl: string;
  availability: string;
  status: string;
  adminNotes: string;
  consent: boolean;

  segment: Mood | null;
  scriptId: string | null;
  videoPublicLink: string | null;

  createdAt: string;
  updatedAt: string;
}

export function serializeUser(user: UserRow): UserDTO {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone,
    description: user.description,
    gender: user.gender,
    age: user.age,
    city: user.city,
    specialty: user.specialty,
    experienceYears: user.experienceYears ?? null,
    equipment: user.equipment ?? "",
    portfolioUrl: user.portfolioUrl ?? "",
    availability: user.availability,
    status: user.status,
    adminNotes: user.adminNotes ?? "",
    consent: user.consent,

    segment: (user.segment && (user.segment as Mood)) || null,
    scriptId: user.scriptId ?? null,
    videoPublicLink: user.videoPublicLink ?? null,

    createdAt: new Date(user.createdAt).toISOString(),
    updatedAt: new Date(user.updatedAt).toISOString(),
  };
}

export type { IUser, UserRow };
