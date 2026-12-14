"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { StatsResponse } from "@/lib/types";
import { btnSecondary, cardClass, humanize } from "@/components/ui";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <div className={cardClass}>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      if (!response.ok) {
        setError(
          response.status === 401
            ? "Your session expired. Please sign in again."
            : "Could not load the statistics.",
        );
        return;
      }
      setStats((await response.json()) as StatsResponse);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const statusCount = (key: string) =>
    stats?.byStatus.find((item) => item.key === key)?.count ?? 0;

  const maxSpecialty = Math.max(
    1,
    ...(stats?.bySpecialty.map((item) => item.count) ?? [0]),
  );
  const maxCity = Math.max(1, ...(stats?.byCity.map((item) => item.count) ?? [0]));

  return (
    <div className="mx-auto w-full max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Camera crew applications at a glance.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/dashboard/users" className={btnSecondary}>
            Manage users
          </Link>
          <button
            type="button"
            onClick={() => void load()}
            className={btnSecondary}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </div>
      ) : null}

      {loading && !stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={`${cardClass} skeleton`}>
              <div className="h-4 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="mt-3 h-8 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
          ))}
        </div>
      ) : stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total users"
              value={stats.total}
              hint="All applications in the database"
            />
            <StatCard
              label="New this week"
              value={stats.newThisWeek}
              hint="Submitted in the last 7 days"
            />
            <StatCard
              label="Shortlisted"
              value={statusCount("shortlisted")}
              hint="Waiting for a final decision"
            />
            <StatCard
              label="Hired"
              value={statusCount("hired")}
              hint="Active crew members"
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <section className={cardClass} aria-labelledby="specialty-heading">
              <h2 id="specialty-heading" className="text-base font-semibold">
                By specialty
              </h2>
              {stats.bySpecialty.length === 0 ? (
                <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                  No applications yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {stats.bySpecialty.map((item) => (
                    <li key={item.key}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{humanize(item.key)}</span>
                        <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                          {item.count}
                        </span>
                      </div>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                        role="img"
                        aria-label={`${humanize(item.key)}: ${item.count}`}
                      >
                        <div
                          className="h-full rounded-full bg-zinc-900 dark:bg-zinc-200"
                          style={{
                            width: `${Math.max(4, (item.count / maxSpecialty) * 100)}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={cardClass} aria-labelledby="city-heading">
              <h2 id="city-heading" className="text-base font-semibold">
                Top cities
              </h2>
              {stats.byCity.length === 0 ? (
                <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                  No applications yet.
                </p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {stats.byCity.map((item, index) => (
                    <li key={item.key} className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold dark:bg-zinc-800">
                        {index + 1}
                      </span>
                      <span className="flex-1 truncate text-sm">{item.key}</span>
                      <span className="text-sm tabular-nums text-zinc-500 dark:text-zinc-400">
                        {item.count}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                      >
                        <span
                          className="block h-full rounded-full bg-zinc-900 dark:bg-zinc-200"
                          style={{
                            width: `${Math.max(6, (item.count / maxCity) * 100)}%`,
                          }}
                        />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
