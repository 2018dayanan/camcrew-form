import { Schema, model, models, type Model } from "mongoose";
import {
  AVAILABILITIES,
  GENDERS,
  SPECIALTIES,
  STATUSES,
  type Availability,
  type Gender,
  type Specialty,
  type UserStatus,
} from "@/lib/constants";
import { MOODS, type Mood } from "@/lib/casting";

export interface IUser {
  name: string;
  email: string;
  phone: string;
  description: string;
  gender: Gender;
  age: number;
  city: string;
  specialty: Specialty;
  experienceYears?: number;
  equipment?: string;
  portfolioUrl?: string;
  availability: Availability;
  status: UserStatus;
  adminNotes?: string;
  consent: boolean;

  // Casting submission: one mood + one chosen script + one Google Drive public video link.
  segment?: Mood;
  scriptId?: string;
  videoPublicLink?: string;

  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    gender: { type: String, enum: GENDERS, required: true },
    age: { type: Number, required: true, min: 16, max: 80 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    specialty: { type: String, enum: SPECIALTIES, default: "other" },
    experienceYears: { type: Number, min: 0, max: 70 },
    equipment: { type: String, trim: true, maxlength: 300 },
    portfolioUrl: { type: String, trim: true, maxlength: 500 },
    availability: { type: String, enum: AVAILABILITIES, default: "freelance" },
    status: { type: String, enum: STATUSES, default: "new" },
    adminNotes: { type: String, trim: true, maxlength: 2000 },
    consent: { type: Boolean, required: true },

    segment: { type: String, enum: MOODS },
    scriptId: { type: String, trim: true, maxlength: 60 },
    videoPublicLink: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

// email already has a unique index from the field definition.
UserSchema.index({ city: 1 });
UserSchema.index({ status: 1 });
UserSchema.index({ createdAt: -1 });

UserSchema.set("toJSON", {
  transform: (_doc, ret) => {
    const plain = ret as unknown as Record<string, unknown>;
    delete plain.__v;
    return plain;
  },
});

export const User: Model<IUser> =
  (models.User as Model<IUser>) || model<IUser>("User", UserSchema);
