"use client";

import { selectPeers, useHMSStore } from "@100mslive/react-sdk";
import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import Peer from "../ui/peer";

// Pick the cols/rows split that gives the biggest tiles for the available area.
function getGrid(n: number, w: number, h: number) {
  const ar = w >= h ? 16 / 9 : 3 / 4; // landscape tiles vs portrait tiles
  let best = { cols: 1, rows: Math.max(n, 1), score: -1, fw: 0, fh: 0 };
  for (let cols = 1; cols <= Math.max(n, 1); cols++) {
    const rows = Math.ceil(n / cols);
    const tw = w / cols;
    const th = h / rows;
    const fw = Math.min(tw, th * ar);
    const score = fw * (fw / ar);
    if (score > best.score) best = { cols, rows, score, fw, fh: fw / ar };
  }
  return best;
}

export default function Conference() {
  const peers = useHMSStore(selectPeers);
  const loading = peers.length === 0;

  const areaRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [page, setPage] = useState(0);

  // Measure the real available area (works for rotation, split-screen, sidebars)
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading]);

  // Local peer always first so you never page away from yourself
  const sorted = useMemo(
    () => [...peers].sort((a, b) => Number(b.isLocal) - Number(a.isLocal)),
    [peers]
  );

  const perPage = size.w < 640 ? 4 : size.w < 1024 ? 6 : 9;
  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const currentPage = Math.min(page, totalPages - 1);
  const visible = sorted.slice(currentPage * perPage, (currentPage + 1) * perPage);
  const { cols, rows, fw, fh } = getGrid(visible.length, size.w, size.h);

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-neutral-400">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm">Connecting…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col px-1 pt-2 sm:px-4 sm:pt-4">
      {/* Peer grid: flex-wrap + centered so a partial last row stays centered */}
      <div
        ref={areaRef}
        className="flex min-h-0 w-full flex-1 flex-wrap content-center justify-center overflow-hidden"
      >
        {visible.map((peer) => (
          <div
            key={peer.id}
            className="flex items-center justify-center"
            style={{ width: `${100 / cols}%`, height: `${100 / rows}%` }}
          >
            <div className="p-1 sm:p-1.5" style={{ width: fw, height: fh }}>
              <Peer peer={peer} />
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex shrink-0 items-center justify-center gap-3 py-2">
          <button
            onClick={() => setPage(Math.max(currentPage - 1, 0))}
            disabled={currentPage === 0}
            aria-label="Previous page"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 transition-colors hover:bg-neutral-700 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                aria-label={`Page ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentPage ? "w-4 bg-white" : "w-1.5 bg-neutral-600 hover:bg-neutral-500"
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setPage(Math.min(currentPage + 1, totalPages - 1))}
            disabled={currentPage === totalPages - 1}
            aria-label="Next page"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 text-neutral-300 transition-colors hover:bg-neutral-700 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}