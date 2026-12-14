import { Schema, model, models, type Model } from "mongoose";

export type AdminRole = "superadmin" | "admin";

export interface IAdmin {
  name: string;
  email: string;
  hashpass: string;
  userrole: AdminRole;
  failedLoginAttempts: number;
  lockUntil?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSchema = new Schema<IAdmin>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    hashpass: { type: String, required: true, select: false },
    userrole: {
      type: String,
      enum: ["superadmin", "admin"],
      default: "admin",
    },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
  },
  { timestamps: true },
);

AdminSchema.set("toJSON", {
  transform: (_doc, ret) => {
    const plain = ret as unknown as Record<string, unknown>;
    delete plain.hashpass;
    delete plain.__v;
    return plain;
  },
});

export const Admin: Model<IAdmin> =
  (models.Admin as Model<IAdmin>) || model<IAdmin>("Admin", AdminSchema);
