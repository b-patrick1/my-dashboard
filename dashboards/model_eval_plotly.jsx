import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { useQuery } from "@malloyyo/dashboard";
import {
  COLORS,
  EvalDashboardLayout,
  buildSportEvalTitle,
  formatGapPp,
  formatNumber,
  formatPct,
  getSmallSampleNote,
} from "./model_eval_shared.js";

function PlotlyBarChart({ rows, loading }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (!rows.length) {
      Plotly.purge(el);
      return;
    }

    const sports = rows.map((r) => r.sport);
    const aValues = rows.map((r) => (r.a_precision == null ? null : Number(r.a_precision)));
    const bValues = rows.map((r) => (r.b_precision == null ? null : Number(r.b_precision)));

    const customdata = rows.map((r) => {
      const note = getSmallSampleNote(r.n_entries);
      return [
        formatNumber(r.n_entries),
        formatPct(r.a_precision),
        formatPct(r.b_precision),
        formatGapPp(r.precision_gap),
        note ? `<br><b>Note:</b> ${note}` : "",
      ];
    });

    const hovertemplate =
      "<b>%{y}</b><br>" +
      "Sample size (n): %{customdata[0]}<br>" +
      "Model A precision: %{customdata[1]}<br>" +
      "Model B precision: %{customdata[2]}<br>" +
      "Gap (B − A): %{customdata[3]}" +
      "%{customdata[4]}<extra></extra>";

    const traces = [
      {
        name: "Model A",
        type: "bar",
        orientation: "h",
        y: sports,
        x: aValues,
        marker: { color: COLORS.modelA },
        customdata,
        hovertemplate,
      },
      {
        name: "Model B",
        type: "bar",
        orientation: "h",
        y: sports,
        x: bValues,
        marker: { color: COLORS.modelB },
        customdata,
        hovertemplate,
      },
    ];

    const layout = {
      barmode: "group",
      height: 460,
      margin: { l: 165, r: 24, t: 38, b: 54 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      font: { family: "system-ui, sans-serif", size: 12 },
      legend: { orientation: "h", x: 0, y: 1.08 },
      xaxis: {
        tickformat: ".0%",
        rangemode: "tozero",
        range: [0, null],
        title: { text: "Precision (% of flagged entries winning a medal)" },
        gridcolor: "rgba(128,128,128,0.18)",
        zerolinecolor: "rgba(128,128,128,0.35)",
      },
      yaxis: {
        type: "category",
        autorange: "reversed",
        automargin: true,
      },
      hoverlabel: {
        bgcolor: "#ffffff",
        bordercolor: "#d1d5db",
        font: { color: "#111827", size: 12 },
      },
    };

    Plotly.react(el, traces, layout, { responsive: true, displayModeBar: false });
  }, [rows]);

  useEffect(() => {
    return () => {
      if (containerRef.current) Plotly.purge(containerRef.current);
    };
  }, []);

  if (!rows.length && !loading) {
    return (
      <div style={{ padding: 24, color: "var(--dash-muted, #6b7280)", fontSize: 13 }}>
        No evaluation entries match the selected filters.
      </div>
    );
  }

  return (
    <div style={{ opacity: loading ? 0.5 : 1, transition: "opacity 150ms" }}>
      <div ref={containerRef} style={{ width: "100%", minHeight: 460 }} />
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
        <PlotlyBarChart rows={rows} loading={loading} />
      )}
    </EvalDashboardLayout>
  );
}
