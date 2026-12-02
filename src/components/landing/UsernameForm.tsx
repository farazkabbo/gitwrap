"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { isValidUsername } from "@/lib/year";
import { Icon } from "@/components/Icon";

/** Accepts "octocat", "@octocat" or "https://github.com/octocat". */
function normalize(input: string): string {
  const v = input.trim().replace(/^@/, "");
  const m = /github\.com\/([^/?#\s]+)/i.exec(v);
  return m ? m[1] : v;
}

export function UsernameForm({ years, defaultYear }: { years: number[]; defaultYear: number }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [year, setYear] = useState(defaultYear);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = useId();
  const errorId = useId();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const login = normalize(name);
    if (!isValidUsername(login)) {
      setError("That doesn't look like a GitHub username.");
      return;
    }
    setError(null);
    startTransition(() => router.push(`/wrapped/${encodeURIComponent(login)}?year=${year}`));
  }

  return (
    <div className="w-full">
    <form onSubmit={submit} className="flex w-full flex-col gap-3 sm:flex-row" noValidate>
      <label htmlFor={inputId} className="sr-only">
        GitHub username
      </label>
      <div className="flex flex-1 items-center rounded-xl border-2 border-[#0d0d0d] bg-[#f4f1ea] px-4 text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d] focus-within:shadow-[4px_4px_0_#d7ff3a]">
        <span aria-hidden className="font-mono font-bold text-[#0d0d0d]/55">
          github.com/
        </span>
        <input
          id={inputId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className="h-14 w-full bg-transparent font-mono text-lg font-bold outline-none placeholder:text-[#0d0d0d]/35"
        />
      </div>
      <label className="sr-only" htmlFor={`${inputId}-year`}>
        Year
      </label>
      <select
        id={`${inputId}-year`}
        value={year}
        onChange={(e) => setYear(Number(e.target.value))}
        className="h-14 rounded-xl border-2 border-[#0d0d0d] bg-[#f4f1ea] px-4 font-mono text-lg font-bold text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d] outline-none"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="font-wide h-14 rounded-xl border-2 border-[#0d0d0d] bg-[#d7ff3a] px-7 text-lg text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60"
      >
        {pending ? (
          "Wrapping…"
        ) : (
          <span className="flex items-center gap-2">
            Unwrap <Icon name="arrowRight" size={20} strokeWidth={3} />
          </span>
        )}
      </button>
    </form>
    {error && (
      <p id={errorId} role="alert" className="mt-3 font-mono text-sm font-bold text-[#d7ff3a]">
        {error}
      </p>
    )}
    </div>
  );
}
