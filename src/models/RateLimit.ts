import { Schema, model, models, type Model } from "mongoose";

export interface IRateLimit {
  key: string;
  count: number;
  expireAt: Date;
  updatedAt: Date;
}

const RateLimitSchema = new Schema<IRateLimit>(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
    expireAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

// TTL index: Mongo removes the document after the window ends, so counters
// work across serverless instances without a long lived process.
RateLimitSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
// key already has a unique index from the field definition.

export const RateLimit: Model<IRateLimit> =
  (models.RateLimit as Model<IRateLimit>) ||
  model<IRateLimit>("RateLimit", RateLimitSchema);
