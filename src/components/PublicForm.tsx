"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import {
  AVAILABILITIES,
  GENDERS,
  SPECIALTIES,
} from "@/lib/constants";
import {
  HUMANIZED_MOODS,
  MOOD_DESCRIPTIONS,
  MOODS,
  type Mood,
} from "@/lib/casting";
import {
  type ScriptChoice,
  scriptsForMood,
  scriptTitleForId,
} from "@/lib/casting";
import { userFormSchema, type UserFormValues } from "@/lib/validators";
import {
  btnPrimary,
  cardClass,
  errorClass,
  humanize,
  inputClass,
  labelClass,
} from "@/components/ui";

type Page = "mood" | "details";

const defaultValues: UserFormValues = {
  name: "",
  email: "",
  phone: "",
  description: "",
  gender: "male",
  age: 25,
  city: "",
  specialty: "photographer",
  experienceYears: undefined,
  equipment: "",
  portfolioUrl: "",
  availability: "freelance",
  consent: false,

  // Casting page values are stored separately for the two-step flow.
  segment: undefined,
  scriptId: "",
  videoPublicLink: "",
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className={errorClass} role="alert">
      {message}
    </p>
  );
}

function ScriptCard({
  script,
  selected,
  onSelect,
}: {
  script: { id: string; title: string; emotion: string; performance: string; text: string };
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`${cardClass} w-full text-left transition-colors ${selected
          ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/40"
          : "hover:border-zinc-400 dark:hover:border-zinc-600"
        }`}
      aria-pressed={selected}
    >
      <div className={`rounded border p-4 ${selected
          ? "border-zinc-300 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
        }`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">{script.title}</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {script.emotion}
            </p>
          </div>
          <span
            className={`shrink-0 rounded text-xs font-medium ${selected
                ? "bg-emerald-600 text-white"
                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
          >
            {selected ? "Selected" : "Select"}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {script.text}
        </p>

        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          {script.performance}
        </p>
      </div>
    </button>
  );
}

export function PublicForm() {
  const [page, setPage] = useState<Page>("mood");
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues,
    mode: "onTouched",
  });

  const currentScriptId = watch("scriptId");

  function chooseMood(mood: Mood) {
    setSelectedMood(mood);
    setValue("segment", mood);
    setValue("scriptId", "");
  }

  function chooseScript(scriptId: string) {
    setValue("scriptId", scriptId);
  }

  const selectedScript =
    selectedMood && currentScriptId
      ? scriptsForMood(selectedMood).find((script) => script.id === currentScriptId)
      : null;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          experienceYears: values.experienceYears ?? null,
          website: honeypot,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        toast.error(
          response.status === 429
            ? "Too many submissions from this device. Please wait a few minutes."
            : response.status === 409
              ? "This email is already registered. Use another email or contact us."
              : (data?.error ?? "Could not send your details. Please try again."),
        );
        return;
      }

      reset(defaultValues);
      setSelectedMood(null);
      setPage("mood");
      setHoneypot("");
      setSubmitted(true);
      toast.success("Thanks! Your details are in.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Network error. Check your connection and try again.");
    }
  });

  if (submitted) {
    return (
      <div className={`${cardClass} text-center`}>
        <div
          aria-hidden="true"
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl dark:bg-emerald-500/15"
        >
          ✓
        </div>
        <h2 className="text-xl font-semibold">Application received</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
          Thanks for your interest. Our team reviews every application and will
          contact you if there is a match.
        </p>
        <button
          type="button"
          className={`${btnPrimary} mt-6`}
          onClick={() => setSubmitted(false)}
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {page === "mood" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!selectedMood || !currentScriptId) {
              toast.error("Please select a mood and one script.");
              return;
            }
            setPage("details");
          }}
          noValidate
          className={cardClass}
          aria-label="Choose mood and script"
        >
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Please select one mood category, then one script from that category. You will record and submit only one short video for that script. Selecting a category is mandatory to proceed.
            </p>
          </p>

          <fieldset className="mt-5">
            <legend className={labelClass}>Choose a mood <span className="text-red-500">*</span></legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {MOODS.map((mood) => (
                <button
                  key={mood}
                  type="button"
                  onClick={() => chooseMood(mood)}
                  className={`${cardClass} w-full text-left transition-colors ${selectedMood === mood
                      ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/40"
                      : "hover:border-zinc-400 dark:hover:border-zinc-600"
                    }`}
                  aria-pressed={selectedMood === mood}
                >
                  <div className={`rounded border p-4 ${selectedMood === mood
                      ? "border-zinc-300 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
                      : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
                    }`}>
                    <p className="text-sm font-semibold">{HUMANIZED_MOODS[mood]}</p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{MOOD_DESCRIPTIONS[mood]}</p>
                  </div>
                </button>
              ))}
            </div>
          </fieldset>

          {selectedMood && (
            <div className="mt-6">
              <p className={labelClass}>Choose one script <span className="text-red-500">*</span></p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Select only one script to perform. You will record and submit one video for
                this script.
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {scriptsForMood(selectedMood).map((script) => (
                  <ScriptCard
                    key={script.id}
                    script={script}
                    selected={script.id === currentScriptId}
                    onSelect={() => chooseScript(script.id)}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-zinc-200 pt-4 sm:flex-row sm:justify-end dark:border-zinc-800">
            <button
              type="button"
              className={`${errorClass} mt-2 sm:mt-0`}
              disabled={isSubmitting}
            >
              Back
            </button>
            <button
              type="submit"
              className={btnPrimary}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving…" : "Next: your details"}
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={onSubmit}
          noValidate
          className={cardClass}
          aria-label="Camera crew application"
        >
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            You chose <strong>{HUMANIZED_MOODS[selectedMood ?? "happy"]}</strong> and
            <strong>{selectedScript ? scriptTitleForId(selectedScript.id) : "one script"}</strong>.
            Now add your details and your Google Drive video link.
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-1">
              <label htmlFor="name" className={labelClass}>
                Full name <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                className={inputClass}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? "name-error" : undefined}
                placeholder="Alex Morgan"
                {...register("name")}
              />
              <FieldError id="name-error" message={errors.name?.message} />
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className={inputClass}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                placeholder="alex@example.com"
                {...register("email")}
              />
              <FieldError id="email-error" message={errors.email?.message} />
            </div>

            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className={inputClass}
                aria-invalid={!!errors.phone}
                aria-describedby={
                  errors.phone ? "phone-error" : "phone-hint"
                }
                placeholder="+1 555 010 2030"
                {...register("phone")}
              />
              <p id="phone-hint" className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                7 to 15 digits. A + prefix is allowed.
              </p>
              <FieldError id="phone-error" message={errors.phone?.message} />
            </div>

            <div>
              <label htmlFor="city" className={labelClass}>
                City <span className="text-red-500">*</span>
              </label>
              <input
                id="city"
                type="text"
                autoComplete="address-level2"
                className={inputClass}
                aria-invalid={!!errors.city}
                aria-describedby={errors.city ? "city-error" : undefined}
                placeholder="Austin"
                {...register("city")}
              />
              <FieldError id="city-error" message={errors.city?.message} />
            </div>

            <div>
              <label htmlFor="age" className={labelClass}>
                Age <span className="text-red-500">*</span>
              </label>
              <input
                id="age"
                type="number"
                inputMode="numeric"
                min={16}
                max={80}
                className={inputClass}
                aria-invalid={!!errors.age}
                aria-describedby={errors.age ? "age-error" : undefined}
                {...register("age", {
                  setValueAs: (value) =>
                    value === "" || value === null || value === undefined
                      ? undefined
                      : Number(value),
                })}
              />
              <FieldError id="age-error" message={errors.age?.message} />
            </div>

            <div>
              <label htmlFor="gender" className={labelClass}>
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                id="gender"
                className={inputClass}
                aria-invalid={!!errors.gender}
                aria-describedby={errors.gender ? "gender-error" : undefined}
                {...register("gender")}
              >
                {GENDERS.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
              <FieldError id="gender-error" message={errors.gender?.message} />
            </div>

            <div>
              <label htmlFor="specialty" className={labelClass}>
                Specialty <span className="text-red-500">*</span>
              </label>
              <select
                id="specialty"
                className={inputClass}
                aria-invalid={!!errors.specialty}
                aria-describedby={errors.specialty ? "specialty-error" : undefined}
                {...register("specialty")}
              >
                {SPECIALTIES.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
              <FieldError id="specialty-error" message={errors.specialty?.message} />
            </div>

            <div>
              <label htmlFor="availability" className={labelClass}>
                Availability <span className="text-red-500">*</span>
              </label>
              <select
                id="availability"
                className={inputClass}
                aria-invalid={!!errors.availability}
                aria-describedby={
                  errors.availability ? "availability-error" : undefined
                }
                {...register("availability")}
              >
                {AVAILABILITIES.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
              <FieldError
                id="availability-error"
                message={errors.availability?.message}
              />
            </div>

            <div>
              <label htmlFor="experienceYears" className={labelClass}>
                Years of experience
              </label>
              <input
                id="experienceYears"
                type="number"
                inputMode="numeric"
                min={0}
                max={70}
                className={inputClass}
                aria-invalid={!!errors.experienceYears}
                aria-describedby={
                  errors.experienceYears ? "experience-error" : undefined
                }
                placeholder="3"
                {...register("experienceYears", {
                  setValueAs: (value) =>
                    value === "" || value === null || value === undefined
                      ? undefined
                      : Number(value),
                })}
              />
              <FieldError
                id="experience-error"
                message={errors.experienceYears?.message}
              />
            </div>

            <div>
              <label htmlFor="portfolioUrl" className={labelClass}>
                Portfolio URL
              </label>
              <input
                id="portfolioUrl"
                type="url"
                inputMode="url"
                className={inputClass}
                aria-invalid={!!errors.portfolioUrl}
                aria-describedby={
                  errors.portfolioUrl ? "portfolio-error" : undefined
                }
                placeholder="https://your-portfolio.com"
                {...register("portfolioUrl")}
              />
              <FieldError
                id="portfolio-error"
                message={errors.portfolioUrl?.message}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="equipment" className={labelClass}>
                Equipment you use
              </label>
              <input
                id="equipment"
                type="text"
                className={inputClass}
                aria-invalid={!!errors.equipment}
                aria-describedby={errors.equipment ? "equipment-error" : undefined}
                placeholder="Sony FX3, DJI Mavic 3, Aputure lights"
                {...register("equipment")}
              />
              <FieldError id="equipment-error" message={errors.equipment?.message} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="description" className={labelClass}>
                About you and your work <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                rows={5}
                maxLength={1000}
                className={inputClass}
                aria-invalid={!!errors.description}
                aria-describedby={
                  errors.description ? "description-error" : "description-hint"
                }
                placeholder="Tell us what you shoot, where you work and a highlight of your recent work."
                {...register("description")}
              />
              <p
                id="description-hint"
                className="mt-1 text-xs text-zinc-500 dark:text-zinc-400"
              >
                Up to 1000 characters.
              </p>
              <FieldError
                id="description-error"
                message={errors.description?.message}
              />
            </div>
          </div>

          {/* Honeypot: real users never see or fill this. */}
          <div aria-hidden="true" className="honeypot">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(event) => setHoneypot(event.target.value)}
            />
          </div>

          <div className="mt-6 rounded-lg border border-zinc-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
            <p className="text-sm leading-relaxed text-amber-800 dark:text-amber-200">
              <strong>Google Drive video link</strong>
              <br />
              Upload your video to Google Drive, then make the link public. Share it with
              “Anyone with the link”.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-amber-800 dark:text-amber-200">
              Please test the link in a private or incognito window before submitting. If the
              video does not play there, we may not be able to view it.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="videoPublicLink" className={labelClass}>
              Google Drive public video link <span className="text-red-500">*</span>
            </label>
            <input
              id="videoPublicLink"
              type="url"
              inputMode="url"
              className={inputClass}
              aria-invalid={!!errors.videoPublicLink}
              aria-describedby={
                errors.videoPublicLink ? "video-link-error" : "video-link-hint"
              }
              placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
              {...register("videoPublicLink")}
            />
            <p
              id="video-link-hint"
              className="mt-1 text-xs text-zinc-500 dark:text-zinc-400"
            >
              Paste the public Drive link for the script you chose above.
            </p>
            <FieldError
              id="video-link-error"
              message={errors.videoPublicLink?.message}
            />
          </div>

          <div className="mt-6 rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
            <label htmlFor="consent" className="flex items-start gap-3">
              <input
                id="consent"
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 dark:border-zinc-600 dark:bg-zinc-900"
                aria-invalid={!!errors.consent}
                aria-describedby={errors.consent ? "consent-error" : undefined}
                {...register("consent")}
              />
              <span className="text-sm text-zinc-700 dark:text-zinc-300">
                I agree that my data can be stored and used to review my
                application. <span className="text-red-500">*</span>
              </span>
            </label>
            {errors.consent ? (
              <p id="consent-error" className={errorClass} role="alert">
                {errors.consent.message}
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => setPage("mood")}
              className={errorClass}
            >
              Change script choice
            </button>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Fields marked <span className="text-red-500">*</span> are required.
            </p>
            <button type="submit" className={btnPrimary} disabled={isSubmitting}>
              {isSubmitting ? "Sending…" : "Send my details"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
