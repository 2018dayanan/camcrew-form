import Link from "next/link";
import Image from "next/image";
import { PublicForm } from "@/components/PublicForm";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LOGO_PATH } from "@/lib/brand";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/70">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Image src={LOGO_PATH} alt="Cam Crew" width={36} height={36} priority />
            <span>Cam Crew</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {/* <Link
              href="/admin/login"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium transition hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Admin
            </Link> */}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <section className="mb-8 max-w-2xl">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Now recruiting
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Join our camera crew
          </h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Tell us about your work. We hire photographers, videographers, drone
            pilots and editors for shoots across the country. It takes about two
            minutes.
          </p>
        </section>

        <PublicForm />

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Paid shoots",
              body: "Work on commercial, documentary and event productions.",
            },
            {
              title: "Your gear",
              body: "Use your own kit or ours. Tell us what you shoot with.",
            },
            {
              title: "Flexible work",
              body: "Full-time, part-time and freelance roles are open.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <h2 className="text-sm font-semibold">{item.title}</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {item.body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-zinc-200 px-4 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <p>© Cam Crew. Your data is stored only to review your application.</p>
        <p className="mt-2">
          Developed by{" "}
          <a
            href="https://eonpulsetech.com/"
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            EonpulseTech
          </a>
        </p>
      </footer>
    </div>
  );
}
