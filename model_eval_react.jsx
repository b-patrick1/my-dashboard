import React, { useMemo, useRef, useState } from "react";
import { useQuery } from "@malloyyo/dashboard";
import {
  COLORS,
  EvalDashboardLayout,
  buildSportEvalTitle,
  formatGapPp,
  formatNumber,
  formatPct,
  getSmallSampleNote,
} from "./dashboards/model_eval_shared.js";

function ReactBarChart({ rows, loading }) {
  const wrapRef = useRef(null);
  const [hovered, setHovered] = useState(null);

  const { axisMax, ticks } = useMemo(() => {
    let maxVal = 0;
    for (const r of rows) {
      if (r.a_precision != null) maxVal = Math.max(maxVal, Number(r.a_precision));
      if (r.b_precision != null) maxVal = Math.max(maxVal, Number(r.b_precision));
    }
    const maxPct = Math.max(0.1, Math.ceil((maxVal + 0.02) * 10) / 10);
    const step = maxPct <= 0.6 ? 0.1 : 0.2;
    const tickList = [];
    for (let t = 0; t <= maxPct + 1e-9; t += step) {
      tickList.push(Math.round(t * 100) / 100);
    }
    return { axisMax: maxPct, ticks: tickList };
  }, [rows]);

  const handleMove = (e, row) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHovered({
      row,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  if (!rows.length && !loading) {
    return (
      <div style={{ padding: 24, color: "var(--dash-muted, #6b7280)", fontSize: 13 }}>
        No evaluation entries match the selected filters.
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      style={{
        position: "relative",
        opacity: loading ? 0.5 : 1,
        transition: "opacity 150ms",
        fontFamily: "system-ui, sans-serif",
        fontSize: 12,
        paddingTop: 4,
      }}
      onMouseLeave={() => setHovered(null)}
    >
      {/* Legend */}
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 14 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 12, background: COLORS.modelA, borderRadius: 2, display: "inline-block" }} />
          <span>Model A</span>
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 12, background: COLORS.modelB, borderRadius: 2, display: "inline-block" }} />
          <span>Model B</span>
        </span>
      </div>

      {/* Rows + Grid */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rows.map((r) => {
          const aVal = r.a_precision == null ? null : Number(r.a_precision);
          const bVal = r.b_precision == null ? null : Number(r.b_precision);
          const aPct = aVal == null ? 0 : Math.min(100, (aVal / axisMax) * 100);
          const bPct = bVal == null ? 0 : Math.min(100, (bVal / axisMax) * 100);
          const isActive = hovered?.row?.sport === r.sport;

          return (
            <div
              key={r.sport}
              tabIndex={0}
              onMouseEnter={(e) => handleMove(e, r)}
              onMouseMove={(e) => handleMove(e, r)}
              onFocus={(e) => {
                const rect = wrapRef.current?.getBoundingClientRect();
                const rowRect = e.currentTarget.getBoundingClientRect();
                if (rect) {
                  setHovered({
                    row: r,
                    x: Math.min(rect.width - 230, Math.max(170, rowRect.width * 0.45)),
                    y: rowRect.top - rect.top + 8,
                  });
                }
              }}
              onBlur={() => setHovered(null)}
              style={{
                display: "grid",
                gridTemplateColumns: "155px 1fr",
                alignItems: "center",
                gap: 12,
                padding: "3px 4px",
                borderRadius: 4,
                background: isActive ? "rgba(37, 99, 235, 0.05)" : "transparent",
                cursor: "default",
                outline: "none",
              }}
            >
              <div
                style={{
                  textAlign: "right",
                  color: "var(--dash-fg, #111827)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
                title={r.sport}
              >
                {r.sport}
              </div>

              <div
                style={{
                  position: "relative",
                  height: 30,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: 2,
                }}
              >
                {/* Background gridlines */}
                {ticks.map((t) => (
                  <div
                    key={t}
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      left: `${(t / axisMax) * 100}%`,
                      top: -4,
                      bottom: -4,
                      width: 1,
                      background: t === 0 ? "rgba(128,128,128,0.35)" : "rgba(128,128,128,0.16)",
                      pointerEvents: "none",
                    }}
                  />
                ))}

                {/* Model A bar */}
                <div style={{ position: "relative", height: 12, zIndex: 1 }}>
                  {aVal != null && (
                    <div
                      style={{
                        height: "100%",
                        width: `${aPct}%`,
                        background: COLORS.modelA,
                        borderRadius: "0 2px 2px 0",
                        transition: "width 200ms ease",
                      }}
                    />
                  )}
                </div>

                {/* Model B bar */}
                <div style={{ position: "relative", height: 12, zIndex: 1 }}>
                  {bVal != null && (
                    <div
                      style={{
                        height: "100%",
                        width: `${bPct}%`,
                        background: COLORS.modelB,
                        borderRadius: "0 2px 2px 0",
                        transition: "width 200ms ease",
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* X-axis ticks + title */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "155px 1fr",
          gap: 12,
          marginTop: 6,
          padding: "0 4px",
        }}
      >
        <div />
        <div>
          <div style={{ position: "relative", height: 18 }}>
            {ticks.map((t) => (
              <span
                key={t}
                style={{
                  position: "absolute",
                  left: `${(t / axisMax) * 100}%`,
                  transform: "translateX(-50%)",
                  fontSize: 11,
                  color: "var(--dash-muted, #6b7280)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {`${Math.round(t * 100)}%`}
              </span>
            ))}
          </div>
          <div
            style={{
              textAlign: "center",
              marginTop: 6,
              fontSize: 12,
              color: "var(--dash-fg, #374151)",
            }}
          >
            Precision (% of flagged entries winning a medal)
          </div>
        </div>
      </div>

      {/* Floating Tooltip */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            position: "absolute",
            left: Math.min((wrapRef.current?.clientWidth ?? 600) - 240, Math.max(12, hovered.x + 14)),
            top: Math.max(8, hovered.y - 12),
            zIndex: 20,
            pointerEvents: "none",
            background: "#ffffff",
            color: "#111827",
            border: "1px solid #d1d5db",
            borderRadius: 4,
            padding: "8px 10px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            fontSize: 12,
            lineHeight: 1.45,
            minWidth: 210,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 2 }}>{hovered.row.sport}</div>
          <div>Sample size (n): {formatNumber(hovered.row.n_entries)}</div>
          <div>Model A precision: {formatPct(hovered.row.a_precision)}</div>
          <div>Model B precision: {formatPct(hovered.row.b_precision)}</div>
          <div>Gap (B − A): {formatGapPp(hovered.row.precision_gap)}</div>
          {getSmallSampleNote(hovered.row.n_entries) ? (
            <div style={{ marginTop: 2, color: "#b45309", fontWeight: 600 }}>
              Note: {getSmallSampleNote(hovered.row.n_entries)}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "model_eval", givens });
  const title = buildSportEvalTitle(rows, loading);

  return (
    <EvalDashboardLayout title={title}>
      {error ? (
        <pre style={{ color: "crimson", whiteSpace: "pre-wrap", margin: 0 }}>{error}</pre>
      ) : (
        <ReactBarChart rows={rows} loading={loading} />
      )}
    </EvalDashboardLayout>
  );
}
