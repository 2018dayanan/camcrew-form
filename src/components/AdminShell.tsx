"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import type { AdminUser } from "@/lib/types";
import { ThemeToggle } from "@/components/ThemeToggle";
import { btnSecondary, cx } from "@/components/ui";

const NAV = [
  { href: "/admin/dashboard", label: "Overview", exact: true },
  { href: "/admin/dashboard/users", label: "Camera operators", exact: false },
  {
    href: "/admin/dashboard/admins",
    label: "Admins",
    exact: false,
    superadminOnly: true,
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          router.replace("/admin/login");
          return;
        }
        const data = (await response.json()) as { admin: AdminUser };
        setAdmin(data.admin);
      })
      .catch(() => {
        if (active) router.replace("/admin/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      toast.success("Signed out");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const nav = NAV.filter(
    (item) => !item.superadminOnly || admin?.userrole === "superadmin",
  );

  if (!admin) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-zinc-500 dark:text-zinc-400" role="status">
          Loading dashboard…
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="border-b border-zinc-200 bg-white lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between px-4 py-3 lg:px-5 lg:py-5">
          <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm text-white dark:bg-zinc-50 dark:text-zinc-900"
            >
              CC
            </span>
            <span>Cam Crew</span>
          </Link>
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
          </div>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0"
        >
          {nav.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden border-t border-zinc-200 px-4 py-4 lg:block dark:border-zinc-800">
          <p className="truncate text-sm font-medium">{admin.name}</p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            {admin.email}
          </p>
          <p className="mt-1 text-xs capitalize text-zinc-500 dark:text-zinc-400">
            {admin.userrole}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={logout}
              disabled={busy}
              className={`${btnSecondary} flex-1`}
            >
              {busy ? "Signing out…" : "Sign out"}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3 lg:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <p className="truncate text-sm">
            <span className="font-medium">{admin.name}</span>
            <span className="ml-1 text-zinc-500 dark:text-zinc-400">
              ({admin.userrole})
            </span>
          </p>
          <button
            type="button"
            onClick={logout}
            disabled={busy}
            className={`${btnSecondary} px-3 py-1.5 text-xs`}
          >
            {busy ? "…" : "Sign out"}
          </button>
        </div>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
