import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#3333ff] px-6 text-white">
      <div className="max-w-md">
        <div className="flex h-20 w-20 -rotate-6 items-center justify-center rounded-2xl bg-[#d7ff3a] text-[#0d0d0d] shadow-[6px_6px_0_#0d0d0d]">
          <Icon name="search" size={40} strokeWidth={2.4} />
        </div>
        <h1 className="font-wide mt-8 text-4xl leading-[0.95]">No GitHub user by that name.</h1>
        <p className="mt-4 text-lg font-medium">Double-check the spelling. Organizations don&apos;t get a Wrapped, only people do.</p>
        <Link href="/" className="mt-8 inline-block rounded-xl border-2 border-[#0d0d0d] bg-[#d7ff3a] px-5 py-3 font-mono text-sm font-bold text-[#0d0d0d] uppercase shadow-[4px_4px_0_#0d0d0d]">
          Try another username
        </Link>
      </div>
    </main>
  );
}
