"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function StatusLookupForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError("Enter your Transaction ID (example: DP-20261227-AB12CD).");
      return;
    }
    setError(null);
    router.push(`/status/${encodeURIComponent(cleaned)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="tx-code-input" className="text-sm font-bold text-ink">
          Transaction ID
        </label>
        <div className="relative">
          <Search
            className="w-5 h-5 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="tx-code-input"
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setError(null);
            }}
            placeholder="DP-YYYYMMDD-XXXXXX"
            className="input-field pl-12 font-mono uppercase"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-rejected">
          {error}
        </p>
      )}

      <button type="submit" className="btn-primary w-full">
        Check Payment Status
      </button>
    </form>
  );
}
