"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { z } from "zod";
import type { AdminUser } from "@/lib/types";
import { adminCreateSchema } from "@/lib/validators";
import { Modal } from "@/components/Modal";
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  errorClass,
  formatDate,
  inputClass,
  labelClass,
} from "@/components/ui";

type AdminFormValues = z.infer<typeof adminCreateSchema>;

export function AdminsManager() {
  const router = useRouter();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminFormValues>({
    resolver: zodResolver(adminCreateSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      userrole: "admin",
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admins", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.status === 403) {
        setError("Only a superadmin can manage admins.");
        return;
      }
      if (!response.ok) {
        setError("Could not load the admins.");
        return;
      }
      const data = (await response.json()) as { admins: AdminUser[] };
      setAdmins(data.admins);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const onCreate = handleSubmit(async (values) => {
    try {
      const response = await fetch("/api/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => null)) as {
        admin?: AdminUser;
        error?: string;
      } | null;

      if (!response.ok || !data?.admin) {
        toast.error(
          response.status === 409
            ? "An admin with this email already exists."
            : (data?.error ?? "Could not create the admin."),
        );
        return;
      }

      setAdmins((previous) => [data.admin as AdminUser, ...previous]);
      toast.success("Admin created");
      reset({ name: "", email: "", password: "", userrole: "admin" });
    } catch {
      toast.error("Network error. Try again.");
    }
  });

  async function removeAdmin() {
    if (!target) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admins?id=${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        toast.error(data?.error ?? "Could not delete the admin.");
        return;
      }
      setAdmins((previous) => previous.filter((item) => item.id !== target.id));
      setTarget(null);
      toast.success("Admin deleted");
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Admins</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Superadmins can create and delete admin accounts.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-5">
        <section className={`${cardClass} lg:col-span-3`} aria-labelledby="admin-list-heading">
          <h2 id="admin-list-heading" className="text-base font-semibold">
            Current admins
          </h2>

          {loading ? (
            <div className="mt-4 space-y-2" role="status" aria-label="Loading admins">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="skeleton h-14 rounded-lg bg-zinc-100 dark:bg-zinc-800"
                />
              ))}
            </div>
          ) : admins.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
              No admins found.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
              {admins.map((admin) => (
                <li
                  key={admin.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{admin.name}</p>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {admin.email}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {admin.userrole} · added {formatDate(admin.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTarget(admin)}
                    disabled={admin.userrole === "superadmin" && admins.filter((a) => a.userrole === "superadmin").length <= 1}
                    className="shrink-0 text-xs font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${cardClass} lg:col-span-2`} aria-labelledby="new-admin-heading">
          <h2 id="new-admin-heading" className="text-base font-semibold">
            Create an admin
          </h2>
          <form onSubmit={onCreate} noValidate className="mt-3 space-y-3">
            <div>
              <label htmlFor="new-admin-name" className={labelClass}>
                Name
              </label>
              <input
                id="new-admin-name"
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
              <label htmlFor="new-admin-email" className={labelClass}>
                Email
              </label>
              <input
                id="new-admin-email"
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
              <label htmlFor="new-admin-password" className={labelClass}>
                Temporary password
              </label>
              <input
                id="new-admin-password"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                aria-invalid={!!errors.password}
                {...register("password")}
              />
              {errors.password ? (
                <p className={errorClass} role="alert">
                  {errors.password.message}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                At least 10 characters. Share it securely and ask them to change it.
              </p>
            </div>

            <div>
              <label htmlFor="new-admin-role" className={labelClass}>
                Role
              </label>
              <select
                id="new-admin-role"
                className={inputClass}
                {...register("userrole")}
              >
                <option value="admin">Admin</option>
                <option value="superadmin">Superadmin</option>
              </select>
            </div>

            <button
              type="submit"
              className={`${btnPrimary} w-full`}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating…" : "Create admin"}
            </button>
          </form>
        </section>
      </div>

      <Modal
        open={target !== null}
        title="Delete admin"
        onClose={() => setTarget(null)}
      >
        <div className="space-y-4">
          <p className="text-sm">
            Delete <strong>{target?.name}</strong> ({target?.email})? They lose
            access immediately.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={btnSecondary}
              onClick={() => setTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={btnDanger}
              onClick={() => void removeAdmin()}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete admin"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
