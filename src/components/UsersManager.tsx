"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { GENDERS, SPECIALTIES, STATUSES } from "@/lib/constants";
import { HUMANIZED_MOODS, MOODS, type Mood, scriptTitleForId } from "@/lib/casting";
import type { CrewUser } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { UserForm } from "@/components/UserForm";
import {
  badgeClass,
  btnDanger,
  btnPrimary,
  btnSecondary,
  cx,
  formatDate,
  humanize,
  inputClass,
  STATUS_STYLES,
} from "@/components/ui";

type ModalState =
  | { kind: "create" }
  | { kind: "edit"; user: CrewUser }
  | { kind: "view"; user: CrewUser }
  | { kind: "delete"; user: CrewUser }
  | { kind: "bulk-delete" }
  | null;

const PAGE_SIZE = 20;

function castingSelection(user: CrewUser) {
  const mood = user.segment && MOODS.includes(user.segment as Mood)
    ? HUMANIZED_MOODS[user.segment as Mood]
    : user.segment || "Not given";
  const script = user.scriptId ? scriptTitleForId(user.scriptId as Parameters<typeof scriptTitleForId>[0]) : "Not given";
  return { mood, script };
}

function formatCreatedDate(value: string) {
  const date = new Date(value);
  return {
    date: new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date),
    time: new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date),
  };
}

interface UsersResponse {
  users: CrewUser[];
  total: number;
  page: number;
  pages: number;
}

export function UsersManager() {
  const router = useRouter();
  const [users, setUsers] = useState<CrewUser[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState({
    city: "",
    gender: "",
    specialty: "",
    status: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<ModalState>(null);
  const [exporting, setExporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
    if (debouncedSearch) params.set("search", debouncedSearch);
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    return params.toString();
  }, [page, debouncedSearch, filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/users?${query}`, { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok) {
        setError("Could not load the users. Try again.");
        return;
      }
      const data = (await response.json()) as UsersResponse;
      setUsers(data.users);
      setTotal(data.total);
      setPages(data.pages);
      setSelected(new Set());
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }, [query, router]);

  useEffect(() => {
    // Fetching on mount and on query changes is the intended data flow here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function changeFilter(key: keyof typeof filters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setFilters({ city: "", gender: "", specialty: "", status: "" });
    setPage(1);
  }

  const hasFilters =
    debouncedSearch !== "" || Object.values(filters).some(Boolean);

  const allVisibleSelected =
    users.length > 0 && users.every((user) => selected.has(user.id));

  function toggleSelect(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((previous) => {
      const next = new Set(previous);
      if (allVisibleSelected) {
        for (const user of users) next.delete(user.id);
      } else {
        for (const user of users) next.add(user.id);
      }
      return next;
    });
  }

  async function updateStatus(user: CrewUser, status: string) {
    setBusyId(user.id);
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        toast.error("Could not change the status.");
        return;
      }
      setUsers((previous) =>
        previous.map((item) => (item.id === user.id ? { ...item, status } : item)),
      );
      toast.success(`Status changed to ${status}`);
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteUser(user: CrewUser) {
    setDeleting(true);
    try {
      const response = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      if (!response.ok) {
        toast.error("Could not delete the user.");
        return;
      }
      toast.success("User deleted");
      setModal(null);
      await load();
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function bulkDelete() {
    setDeleting(true);
    try {
      const response = await fetch("/api/users/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      const data = (await response.json().catch(() => null)) as {
        deleted?: number;
        error?: string;
      } | null;
      if (!response.ok) {
        toast.error(data?.error ?? "Could not delete the selected users.");
        return;
      }
      toast.success(`${data?.deleted ?? 0} user(s) deleted`);
      setModal(null);
      setPage(1);
      await load();
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      for (const [key, value] of Object.entries(filters)) {
        if (value) params.set(key, value);
      }
      const response = await fetch(`/api/users/export?${params.toString()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        toast.error("Export failed. Try again.");
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const filename =
        match?.[1] ?? `users-${new Date().toISOString().slice(0, 10)}.csv`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch {
      toast.error("Export failed. Try again.");
    } finally {
      setExporting(false);
    }
  }

  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Camera operators</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {total} {total === 1 ? "application" : "applications"} in total
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void exportCsv()}
            className={btnSecondary}
            disabled={exporting || total === 0}
          >
            {exporting ? "Exporting…" : "Download CSV"}
          </button>
          <button
            type="button"
            onClick={() => setModal({ kind: "create" })}
            className={btnPrimary}
          >
            + Add user
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label htmlFor="user-search" className="sr-only">
              Search users
            </label>
            <input
              id="user-search"
              type="search"
              className={inputClass}
              placeholder="Search name, email, phone or city"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-city" className="sr-only">
              Filter by city
            </label>
            <input
              id="filter-city"
              className={inputClass}
              placeholder="City"
              value={filters.city}
              onChange={(event) => changeFilter("city", event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="filter-gender" className="sr-only">
              Filter by gender
            </label>
            <select
              id="filter-gender"
              className={inputClass}
              value={filters.gender}
              onChange={(event) => changeFilter("gender", event.target.value)}
            >
              <option value="">All genders</option>
              {GENDERS.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-specialty" className="sr-only">
              Filter by specialty
            </label>
            <select
              id="filter-specialty"
              className={inputClass}
              value={filters.specialty}
              onChange={(event) => changeFilter("specialty", event.target.value)}
            >
              <option value="">All specialties</option>
              {SPECIALTIES.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="filter-status"
              className={inputClass}
              value={filters.status}
              onChange={(event) => changeFilter("status", event.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasFilters ? (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400"
            >
              Clear filters
            </button>
          </div>
        ) : null}
      </div>

      {selected.size > 0 ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800">
          <span>{selected.size} selected</span>
          <div className="flex gap-2">
            <button
              type="button"
              className={btnSecondary}
              onClick={() => setSelected(new Set())}
            >
              Clear
            </button>
            <button
              type="button"
              className={btnDanger}
              onClick={() => setModal({ kind: "bulk-delete" })}
            >
              Delete selected
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}{" "}
          <button type="button" onClick={() => void load()} className="underline">
            Retry
          </button>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60">
        <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th scope="col" className="w-10 px-3 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all users on this page"
                  checked={allVisibleSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-600"
                />
              </th>
              <th scope="col" className="px-3 py-3">Name</th>
              <th scope="col" className="px-3 py-3">Email</th>
              <th scope="col" className="px-3 py-3">Phone</th>
              <th scope="col" className="px-3 py-3">City</th>
              <th scope="col" className="px-3 py-3">Specialty</th>
              <th scope="col" className="px-3 py-3">Age</th>
              <th scope="col" className="px-3 py-3">Gender</th>
              <th scope="col" className="px-3 py-3">Mood</th>
              <th scope="col" className="px-3 py-3">Script</th>
              <th scope="col" className="px-3 py-3">Status</th>
              <th scope="col" className="px-3 py-3">Created</th>
              <th scope="col" className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr
                  key={`skeleton-${index}`}
                  className="border-t border-zinc-200 dark:border-zinc-800"
                >
                  {Array.from({ length: 13 }).map((__, cell) => (
                    <td key={cell} className="px-3 py-3">
                      <div className="skeleton h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
                    </td>
                  ))}
                </tr>
              ))
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={13} className="px-4 py-16 text-center">
                  <p className="text-sm font-medium">No users found</p>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {hasFilters
                      ? "Try different filters, or clear them."
                      : "Applications will appear here."}
                  </p>
                  {!hasFilters ? (
                    <button
                      type="button"
                      onClick={() => setModal({ kind: "create" })}
                      className={`${btnPrimary} mt-4`}
                    >
                      + Add the first user
                    </button>
                  ) : null}
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr
                  key={user.id}
                  className="border-t border-zinc-200 align-middle hover:bg-zinc-50/70 dark:border-zinc-800 dark:hover:bg-zinc-800/40"
                >
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${user.name}`}
                      checked={selected.has(user.id)}
                      onChange={() => toggleSelect(user.id)}
                      className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-600"
                    />
                  </td>
                  <td className="px-3 py-3 font-medium">{user.name}</td>
                  <td className="px-3 py-3">
                    <a
                      href={`mailto:${user.email}`}
                      className="text-zinc-600 hover:underline dark:text-zinc-300"
                    >
                      {user.email}
                    </a>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <a href={`tel:${user.phone}`} className="hover:underline">
                      {user.phone}
                    </a>
                  </td>
                  <td className="px-3 py-3">{user.city}</td>
                  <td className="px-3 py-3">{humanize(user.specialty)}</td>
                  <td className="px-3 py-3 tabular-nums">{user.age}</td>
                  <td className="px-3 py-3">{humanize(user.gender)}</td>
                  <td className="px-3 py-3">{castingSelection(user).mood}</td>
                  <td className="max-w-52 px-3 py-3">{castingSelection(user).script}</td>
                  <td className="px-3 py-3">
                    <label className="sr-only" htmlFor={`status-${user.id}`}>
                      Status for {user.name}
                    </label>
                    <select
                      id={`status-${user.id}`}
                      value={user.status}
                      disabled={busyId === user.id}
                      onChange={(event) => void updateStatus(user, event.target.value)}
                      className={cx(
                        badgeClass,
                        "cursor-pointer border-0 py-1",
                        STATUS_STYLES[user.status] ?? "",
                      )}
                    >
                      {STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {humanize(value)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <time
                      dateTime={user.createdAt}
                      title={formatDate(user.createdAt)}
                      className="inline-flex flex-col rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-700 dark:bg-zinc-800/70"
                    >
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                        {formatCreatedDate(user.createdAt).date}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {formatCreatedDate(user.createdAt).time}
                      </span>
                    </time>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-end gap-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setModal({ kind: "view", user })}
                        className="text-xs font-semibold text-zinc-600 hover:underline dark:text-zinc-300"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ kind: "edit", user })}
                        className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setModal({ kind: "delete", user })}
                        className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-zinc-500 dark:text-zinc-400">
          Showing {firstRow}–{lastRow} of {total}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={btnSecondary}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={page <= 1 || loading}
          >
            Previous
          </button>
          <span className="px-1 tabular-nums">
            Page {page} of {pages}
          </span>
          <button
            type="button"
            className={btnSecondary}
            onClick={() => setPage((value) => Math.min(pages, value + 1))}
            disabled={page >= pages || loading}
          >
            Next
          </button>
        </div>
      </div>

      <Modal
        open={modal?.kind === "create"}
        title="Add camera operator"
        onClose={() => setModal(null)}
        wide
      >
        <UserForm
          mode="create"
          onCancel={() => setModal(null)}
          onSaved={async () => {
            setModal(null);
            setPage(1);
            await load();
          }}
        />
      </Modal>

      <Modal
        open={modal?.kind === "edit"}
        title="Edit camera operator"
        onClose={() => setModal(null)}
        wide
      >
        {modal?.kind === "edit" ? (
          <UserForm
            mode="edit"
            user={modal.user}
            onCancel={() => setModal(null)}
            onSaved={async () => {
              setModal(null);
              await load();
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={modal?.kind === "view"}
        title="User details"
        onClose={() => setModal(null)}
        wide
      >
        {modal?.kind === "view" ? (
          <div className="space-y-4">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Name", modal.user.name],
                ["Email", modal.user.email],
                ["Phone", modal.user.phone],
                ["City", modal.user.city],
                ["Gender", humanize(modal.user.gender)],
                ["Mood", castingSelection(modal.user).mood],
                ["Selected script", castingSelection(modal.user).script],
                ["Age", String(modal.user.age)],
                ["Specialty", humanize(modal.user.specialty)],
                [
                  "Experience",
                  modal.user.experienceYears === null
                    ? "Not given"
                    : `${modal.user.experienceYears} years`,
                ],
                ["Availability", humanize(modal.user.availability)],
                ["Status", humanize(modal.user.status)],
                ["Created", formatDate(modal.user.createdAt)],
                ["Consent", modal.user.consent ? "Given" : "Not given"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    {label}
                  </dt>
                  <dd className="mt-0.5 break-words">{value}</dd>
                </div>
              ))}

            </dl>

            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Google Drive video
              </p>
              {modal.user.videoPublicLink ? (
                <a
                  href={modal.user.videoPublicLink}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 block break-all text-sm text-blue-600 underline dark:text-blue-400"
                >
                  Open submitted video
                </a>
              ) : (
                <p className="mt-1 text-sm">Not given</p>
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Equipment
              </p>
              <p className="mt-1 text-sm break-words">
                {modal.user.equipment || "Not given"}
              </p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Portfolio
              </p>
              {modal.user.portfolioUrl ? (
                <a
                  href={modal.user.portfolioUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 block break-all text-sm text-blue-600 underline dark:text-blue-400"
                >
                  {modal.user.portfolioUrl}
                </a>
              ) : (
                <p className="mt-1 text-sm">Not given</p>
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Description
              </p>
              <p className="mt-1 whitespace-pre-line text-sm">
                {modal.user.description}
              </p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Admin notes
              </p>
              <p className="mt-1 whitespace-pre-line text-sm">
                {modal.user.adminNotes || "No notes yet."}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => setModal(null)}
              >
                Close
              </button>
              <button
                type="button"
                className={btnPrimary}
                onClick={() => setModal({ kind: "edit", user: modal.user })}
              >
                Edit user
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={modal?.kind === "delete"}
        title="Delete user"
        onClose={() => setModal(null)}
      >
        {modal?.kind === "delete" ? (
          <div className="space-y-4">
            <p className="text-sm">
              Delete <strong>{modal.user.name}</strong> ({modal.user.email})?
              This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => setModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={btnDanger}
                disabled={deleting}
                onClick={() => void deleteUser(modal.user)}
              >
                {deleting ? "Deleting…" : "Delete user"}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={modal?.kind === "bulk-delete"}
        title="Delete selected users"
        onClose={() => setModal(null)}
      >
        <div className="space-y-4">
          <p className="text-sm">
            Delete <strong>{selected.size}</strong> selected user(s)? This cannot
            be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={btnSecondary}
              onClick={() => setModal(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={btnDanger}
              disabled={deleting}
              onClick={() => void bulkDelete()}
            >
              {deleting ? "Deleting…" : "Delete selected"}
            </button>
          </div>
        </div>
      </Modal>

      <span className="sr-only" aria-live="polite">
        {loading ? "Loading users" : `${total} users loaded`}
      </span>
    </div>
  );
}
