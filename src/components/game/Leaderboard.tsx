"use client";

import { useEffect, useState } from "react";
import { getLeaderboard, type LeaderRow } from "@/lib/api";

const MEDALS = ["🥇", "🥈", "🥉"];

/** This week's top players. Loaded only when the results screen shows it. */
export function Leaderboard({ refreshKey = 0, highlight }: { refreshKey?: number; highlight?: string }) {
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    getLeaderboard("week")
      .then((r) => live && (setRows(r), setFailed(false)))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [refreshKey]);

  return (
    <section aria-labelledby="lb-title" className="rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-primary-100">
      <h3 id="lb-title" className="mb-3 text-sm font-extrabold tracking-wider text-primary-800 uppercase">
        This week&apos;s top plates
      </h3>
      {failed ? (
        <p className="text-sm text-ink-soft">The leaderboard couldn&apos;t load right now.</p>
      ) : !rows ? (
        <ul className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-7 animate-pulse rounded-lg bg-primary-50" />
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="text-sm text-ink-soft">No scores yet this week. Yours could be first!</p>
      ) : (
        <ol className="space-y-1.5">
          {rows.map((r) => (
            <li
              key={r.rank}
              className={`flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm ${r.name === highlight ? "bg-primary-50 font-bold" : ""}`}
            >
              <span className="w-7 text-center tabular-nums">{MEDALS[r.rank - 1] ?? r.rank}</span>
              <span className="flex-1 truncate text-ink">{r.name}</span>
              <span className="font-extrabold text-primary-700 tabular-nums">{r.score.toLocaleString("en-US")}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
