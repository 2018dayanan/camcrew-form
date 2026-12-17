"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { z } from "zod";
import {
  AVAILABILITIES,
  GENDERS,
  SPECIALTIES,
  STATUSES,
} from "@/lib/constants";
import {
  MOODS,
  type Mood,
} from "@/lib/casting";
import type { CrewUser } from "@/lib/types";
import { userFormSchema } from "@/lib/validators";
import {
  btnPrimary,
  btnSecondary,
  errorClass,
  humanize,
  inputClass,
  labelClass,
} from "@/components/ui";

const adminFormSchema = userFormSchema.extend({
  status: z.enum(STATUSES),
  adminNotes: z.string().trim().max(2000).optional(),
});

export type AdminFormValues = z.infer<typeof adminFormSchema>;

function enumOrDefault<T extends readonly string[]>(
  list: T,
  value: string | undefined,
  fallback: T[number],
): T[number] {
  return (value && (list as readonly string[]).includes(value)
    ? value
    : fallback) as T[number];
}

function moodOrDefault(
  value: string | null | undefined,
  fallback: Mood,
): Mood {
  return (value && MOODS.includes(value as Mood) ? (value as Mood) : fallback);
}

function buildDefaults(user?: CrewUser): AdminFormValues {
  return {
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    description: user?.description ?? "",
    gender: enumOrDefault(GENDERS, user?.gender, "male"),
    age: user?.age ?? 25,
    city: user?.city ?? "",
    specialty: enumOrDefault(SPECIALTIES, user?.specialty, "photographer"),
    experienceYears: user?.experienceYears ?? undefined,
    equipment: user?.equipment ?? "",
    portfolioUrl: user?.portfolioUrl ?? "",
    availability: enumOrDefault(
      AVAILABILITIES,
      user?.availability,
      "freelance",
    ),
    consent: true,
    status: enumOrDefault(STATUSES, user?.status, "new"),
    adminNotes: user?.adminNotes ?? "",

    // Admin form does not use the casting pages, but the schema now requires these keys.
    segment: moodOrDefault(user?.segment, "happy"),
    scriptId: user?.scriptId ?? "",
    videoPublicLink: user?.videoPublicLink ?? "",
  };
}

export function UserForm({
  mode,
  user,
  onSaved,
  onCancel,
}: {
  mode: "create" | "edit";
  user?: CrewUser;
  onSaved: (user: CrewUser) => void;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminFormValues>({
    resolver: zodResolver(adminFormSchema),
    defaultValues: buildDefaults(user),
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      ...values,
      experienceYears: values.experienceYears ?? null,
      consent: true,
    };

    try {
      const response = await fetch(
        mode === "edit" && user ? `/api/users/${user.id}` : "/api/users",
        {
          method: mode === "edit" ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        fields?: Record<string, string>;
        user?: CrewUser;
      } | null;

      if (!response.ok) {
        if (data?.fields) {
          for (const [key, message] of Object.entries(data.fields)) {
            setError(key as keyof AdminFormValues, { message });
          }
        }
        toast.error(
          response.status === 409
            ? "Another user already uses this email."
            : (data?.error ?? "Could not save the user."),
        );
        return;
      }

      if (data?.user) {
        toast.success(mode === "edit" ? "User updated" : "User created");
        onSaved(data.user);
      } else {
        toast.error("Saved, but the response was incomplete. Refresh the list.");
      }
    } catch {
      toast.error("Network error. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-name" className={labelClass}>
            Full name <span className="text-red-500">*</span>
          </label>
          <input
            id="admin-name"
            className={inputClass}
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name ? (
            <p className={errorClass} role="alert">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-email" className={labelClass}>
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="admin-email"
            type="email"
            className={inputClass}
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email ? (
            <p className={errorClass} role="alert">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-phone" className={labelClass}>
            Phone <span className="text-red-500">*</span>
          </label>
          <input
            id="admin-phone"
            type="tel"
            className={inputClass}
            aria-invalid={!!errors.phone}
            {...register("phone")}
          />
          {errors.phone ? (
            <p className={errorClass} role="alert">
              {errors.phone.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-city" className={labelClass}>
            City <span className="text-red-500">*</span>
          </label>
          <input
            id="admin-city"
            className={inputClass}
            aria-invalid={!!errors.city}
            {...register("city")}
          />
          {errors.city ? (
            <p className={errorClass} role="alert">
              {errors.city.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-age" className={labelClass}>
            Age <span className="text-red-500">*</span>
          </label>
          <input
            id="admin-age"
            type="number"
            min={16}
            max={80}
            className={inputClass}
            aria-invalid={!!errors.age}
            {...register("age", {
              setValueAs: (value) =>
                value === "" || value === null || value === undefined
                  ? undefined
                  : Number(value),
            })}
          />
          {errors.age ? (
            <p className={errorClass} role="alert">
              {errors.age.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-gender" className={labelClass}>
            Gender <span className="text-red-500">*</span>
          </label>
          <select
            id="admin-gender"
            className={inputClass}
            {...register("gender")}
          >
            {GENDERS.map((value) => (
              <option key={value} value={value}>
                {humanize(value)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="admin-specialty" className={labelClass}>
            Specialty
          </label>
          <select
            id="admin-specialty"
            className={inputClass}
            {...register("specialty")}
          >
            {SPECIALTIES.map((value) => (
              <option key={value} value={value}>
                {humanize(value)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="admin-availability" className={labelClass}>
            Availability
          </label>
          <select
            id="admin-availability"
            className={inputClass}
            {...register("availability")}
          >
            {AVAILABILITIES.map((value) => (
              <option key={value} value={value}>
                {humanize(value)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="admin-experience" className={labelClass}>
            Years of experience
          </label>
          <input
            id="admin-experience"
            type="number"
            min={0}
            max={70}
            className={inputClass}
            {...register("experienceYears", {
              setValueAs: (value) =>
                value === "" || value === null || value === undefined
                  ? undefined
                  : Number(value),
            })}
          />
          {errors.experienceYears ? (
            <p className={errorClass} role="alert">
              {errors.experienceYears.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-portfolio" className={labelClass}>
            Portfolio URL
          </label>
          <input
            id="admin-portfolio"
            type="url"
            className={inputClass}
            {...register("portfolioUrl")}
          />
          {errors.portfolioUrl ? (
            <p className={errorClass} role="alert">
              {errors.portfolioUrl.message}
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="admin-equipment" className={labelClass}>
            Equipment
          </label>
          <input
            id="admin-equipment"
            className={inputClass}
            {...register("equipment")}
          />
          {errors.equipment ? (
            <p className={errorClass} role="alert">
              {errors.equipment.message}
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="admin-description" className={labelClass}>
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            id="admin-description"
            rows={3}
            className={inputClass}
            aria-invalid={!!errors.description}
            {...register("description")}
          />
          {errors.description ? (
            <p className={errorClass} role="alert">
              {errors.description.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-status" className={labelClass}>
            Status
          </label>
          <select
            id="admin-status"
            className={inputClass}
            {...register("status")}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {humanize(value)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="admin-notes" className={labelClass}>
            Admin notes
          </label>
          <textarea
            id="admin-notes"
            rows={3}
            className={inputClass}
            placeholder="Internal notes. Never shown to the applicant."
            {...register("adminNotes")}
          />
          {errors.adminNotes ? (
            <p className={errorClass} role="alert">
              {errors.adminNotes.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 pt-4 sm:flex-row sm:justify-end dark:border-zinc-800">
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary} disabled={isSubmitting}>
          {isSubmitting
            ? "Saving…"
            : mode === "edit"
              ? "Save changes"
              : "Create user"}
        </button>
      </div>
    </form>
  );
}
