import React, { useMemo } from "react";
import { VegaChart, useQuery } from "@malloyyo/dashboard";
import {
  COLORS,
  EvalDashboardLayout,
  buildSportEvalTitle,
  formatGapPp,
  formatNumber,
  formatPct,
  getSmallSampleNote,
} from "./dashboards/model_eval_shared.js";

function VegaBarChart({ rows, loading }) {
  const { chartData, hasSmallSample } = useMemo(() => {
    const out = [];
    let anySmall = false;

    rows.forEach((r, idx) => {
      const note = getSmallSampleNote(r.n_entries);
      if (note) anySmall = true;

      const shared = {
        sport: r.sport,
        sport_order: idx,
        n_display: formatNumber(r.n_entries),
        a_display: formatPct(r.a_precision),
        b_display: formatPct(r.b_precision),
        gap_display: formatGapPp(r.precision_gap),
        note_display: note || "—",
      };

      out.push({
        ...shared,
        model: "Model A",
        precision: r.a_precision == null ? null : Number(r.a_precision),
      });
      out.push({
        ...shared,
        model: "Model B",
        precision: r.b_precision == null ? null : Number(r.b_precision),
      });
    });

    return { chartData: out, hasSmallSample: anySmall };
  }, [rows]);

  const spec = useMemo(() => {
    const tooltip = [
      { field: "sport", type: "nominal", title: "Sport" },
      { field: "n_display", type: "nominal", title: "Sample size (n)" },
      { field: "a_display", type: "nominal", title: "Model A precision" },
      { field: "b_display", type: "nominal", title: "Model B precision" },
      { field: "gap_display", type: "nominal", title: "Gap (B − A)" },
    ];
    if (hasSmallSample) {
      tooltip.push({ field: "note_display", type: "nominal", title: "Note" });
    }

    return {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      width: "container",
      height: 420,
      background: "transparent",
      mark: { type: "bar", tooltip: true },
      encoding: {
        y: {
          field: "sport",
          type: "nominal",
          title: null,
          sort: { field: "sport_order", op: "min", order: "ascending" },
          axis: { labelLimit: 180 },
        },
        yOffset: {
          field: "model",
          sort: ["Model A", "Model B"],
        },
        x: {
          field: "precision",
          type: "quantitative",
          title: "Precision (% of flagged entries winning a medal)",
          scale: { domainMin: 0 },
          axis: { format: ".0%" },
        },
        color: {
          field: "model",
          type: "nominal",
          title: null,
          scale: {
            domain: ["Model A", "Model B"],
            range: [COLORS.modelA, COLORS.modelB],
          },
          legend: { orient: "top", direction: "horizontal" },
        },
        tooltip,
      },
      config: {
        view: { stroke: null },
        axis: {
          labelFont: "system-ui, sans-serif",
          titleFont: "system-ui, sans-serif",
          gridColor: "rgba(128,128,128,0.18)",
        },
      },
    };
  }, [hasSmallSample]);

  if (!rows.length && !loading) {
    return (
      <div style={{ padding: 24, color: "var(--dash-muted, #6b7280)", fontSize: 13 }}>
        No evaluation entries match the selected filters.
      </div>
    );
  }

  return (
    <div style={{ opacity: loading ? 0.5 : 1, transition: "opacity 150ms", minHeight: 440 }}>
      {chartData.length > 0 ? <VegaChart spec={spec} data={chartData} /> : null}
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
        <VegaBarChart rows={rows} loading={loading} />
      )}
    </EvalDashboardLayout>
  );
}
