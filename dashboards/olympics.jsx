import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { Controls, Range, Select, useQuery } from "@malloyyo/dashboard";
import {
  COLORS,
  MODEL_A_SUBTITLE_NOTE,
  PageTabs,
  SMALL_N_THRESHOLD,
  ThresholdSlider,
  buildSportEvalTitle,
  formatGapPp,
  formatNumber,
  formatPct,
  getSmallSampleNote,
} from "./model_eval_shared.js";

function formatLift(val) {
  if (val == null || Number.isNaN(Number(val))) return "—";
  return `${Number(val).toFixed(2)}×`;
}

function formatLiftGap(val) {
  if (val == null || Number.isNaN(Number(val))) return "—";
  const n = Number(val);
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}×`;
}

function diffPillStyle(rawDiff) {
  const num = rawDiff == null ? null : Number(rawDiff);
  if (num == null || Number.isNaN(num)) {
    return { background: "rgba(107,114,128,0.12)", color: "var(--dash-muted, #6b7280)" };
  }
  if (num > 0) {
    return { background: "rgba(37,99,235,0.12)", color: "#1d4ed8" };
  }
  if (num < 0) {
    return { background: "rgba(217,119,6,0.14)", color: "#b45309" };
  }
  return { background: "rgba(107,114,128,0.12)", color: "var(--dash-muted, #6b7280)" };
}

function KpiCard({ title, question, bDisplay, aDisplay, diffDisplay, rawDiff, nEntries, extraContext }) {
  const n = Number(nEntries ?? 0);
  const isSmall = n > 0 && n < SMALL_N_THRESHOLD;

  return (
    <div
      style={{
        background: "var(--dash-panel-bg, #fff)",
        border: "1px solid var(--dash-border, #e5e7eb)",
        borderRadius: "var(--dash-radius, 8px)",
        padding: "16px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", color: "var(--dash-muted, #6b7280)" }}>
            {title}
          </div>
          <div style={{ fontSize: 12, color: "var(--dash-muted, #6b7280)", marginTop: 2 }}>{question}</div>
        </div>
        <span
          style={{
            ...diffPillStyle(rawDiff),
            fontSize: 12,
            fontWeight: 600,
            padding: "3px 8px",
            borderRadius: 999,
            whiteSpace: "nowrap",
          }}
          title="Model B minus Model A"
        >
          B − A: {diffDisplay}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 18, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 11, color: COLORS.modelB, fontWeight: 600 }}>Model B</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: COLORS.modelB, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
            {bDisplay}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600 }}>Model A</div>
          <div style={{ fontSize: 22, fontWeight: 600, color: "#6b7280", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>
            {aDisplay}
          </div>
        </div>
      </div>

      <div style={{ fontSize: 11, color: isSmall ? "#b45309" : "var(--dash-muted, #6b7280)", borderTop: "1px solid var(--dash-border, #e5e7eb)", paddingTop: 8 }}>
        <span>Sample size: n = {formatNumber(n)} evaluation entries</span>
        {extraContext ? <span> · {extraContext}</span> : null}
        {isSmall ? <span> (small sample — noisy ratio)</span> : null}
      </div>
    </div>
  );
}

function KpiScorecard({ row, loading }) {
  if (!row && loading) {
    return <div style={{ fontSize: 13, color: "var(--dash-muted, #6b7280)", padding: "8px 0" }}>Loading model scorecard…</div>;
  }
  if (!row) return null;

  const n = row.n_entries ?? 0;
  const baseRate = row.medal_rate == null ? "—" : `${(Number(row.medal_rate) * 100).toFixed(1)}%`;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: 14,
        marginBottom: 18,
        opacity: loading ? 0.55 : 1,
        transition: "opacity 150ms",
      }}
    >
      <KpiCard
        title="Precision"
        question="Share of flagged entries that win a medal"
        bDisplay={formatPct(row.b_precision)}
        aDisplay={formatPct(row.a_precision)}
        diffDisplay={formatGapPp(row.precision_gap)}
        rawDiff={row.precision_gap}
        nEntries={n}
      />
      <KpiCard
        title="Recall"
        question="Share of actual medal winners caught"
        bDisplay={formatPct(row.b_recall)}
        aDisplay={formatPct(row.a_recall)}
        diffDisplay={formatGapPp(row.recall_gap)}
        rawDiff={row.recall_gap}
        nEntries={n}
      />
      <KpiCard
        title="Lift vs. Guessing"
        question="Multiplier over the overall medal rate"
        bDisplay={formatLift(row.b_lift)}
        aDisplay={formatLift(row.a_lift)}
        diffDisplay={formatLiftGap(row.lift_gap)}
        rawDiff={row.lift_gap}
        nEntries={n}
        extraContext={`Base medal rate: ${baseRate}`}
      />
    </div>
  );
}

function PlotlyCard({ title, subtitle, subtitleNote, rows, loading, error, buildFigure, height = 430 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!rows.length) {
      Plotly.purge(el);
      return;
    }
    const { traces, layout } = buildFigure(rows);
    Plotly.react(el, traces, layout, { responsive: true, displayModeBar: false });
  }, [rows, buildFigure]);

  useEffect(() => {
    return () => {
      if (containerRef.current) Plotly.purge(containerRef.current);
    };
  }, []);

  return (
    <section
      style={{
        background: "var(--dash-panel-bg, #fff)",
        border: "1px solid var(--dash-border, #e5e7eb)",
        borderRadius: "var(--dash-radius, 8px)",
        padding: 18,
      }}
    >
      <h2 style={{ fontSize: 16, fontWeight: 650, margin: "0 0 4px", lineHeight: 1.3 }}>{title}</h2>
      <p style={{ fontSize: 12, color: "var(--dash-muted, #6b7280)", margin: subtitleNote ? "0 0 4px" : "0 0 12px" }}>{subtitle}</p>
      {subtitleNote ? (
        <p style={{ fontSize: 12, color: "var(--dash-muted, #6b7280)", margin: "0 0 12px" }}>{subtitleNote}</p>
      ) : null}
      {error ? (
        <pre style={{ color: "crimson", whiteSpace: "pre-wrap", margin: 0 }}>{error}</pre>
      ) : !rows.length && !loading ? (
        <div style={{ padding: 24, color: "var(--dash-muted, #6b7280)", fontSize: 13 }}>
          No evaluation entries match the selected filters.
        </div>
      ) : (
        <div style={{ opacity: loading ? 0.5 : 1, transition: "opacity 150ms" }}>
          <div ref={containerRef} style={{ width: "100%", minHeight: height }} />
        </div>
      )}
    </section>
  );
}

function buildSportFigure(rows) {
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

  return {
    traces: [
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
    ],
    layout: {
      barmode: "group",
      height: 440,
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
    },
  };
}

function buildYearFigure(rows) {
  const years = rows.map((r) => Number(r.game_year));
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
    "<b>Games %{x}</b><br>" +
    "Sample size (n): %{customdata[0]}<br>" +
    "Model A precision: %{customdata[1]}<br>" +
    "Model B precision: %{customdata[2]}<br>" +
    "Gap (B − A): %{customdata[3]}" +
    "%{customdata[4]}<extra></extra>";

  return {
    traces: [
      {
        name: "Model A",
        type: "scatter",
        mode: "lines+markers",
        x: years,
        y: aValues,
        line: { color: COLORS.modelA, width: 2.5 },
        marker: { color: COLORS.modelA, size: 7 },
        customdata,
        hovertemplate,
      },
      {
        name: "Model B",
        type: "scatter",
        mode: "lines+markers",
        x: years,
        y: bValues,
        line: { color: COLORS.modelB, width: 3 },
        marker: { color: COLORS.modelB, size: 8 },
        customdata,
        hovertemplate,
      },
    ],
    layout: {
      height: 360,
      margin: { l: 62, r: 24, t: 38, b: 54 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      font: { family: "system-ui, sans-serif", size: 12 },
      legend: { orientation: "h", x: 0, y: 1.1 },
      hovermode: "closest",
      xaxis: {
        dtick: 2,
        title: { text: "Olympic Games Year (Summer & Winter, 2000–2016)" },
        gridcolor: "rgba(128,128,128,0.14)",
      },
      yaxis: {
        tickformat: ".0%",
        rangemode: "tozero",
        range: [0, null],
        title: { text: "Precision (% winning a medal)" },
        gridcolor: "rgba(128,128,128,0.18)",
        zerolinecolor: "rgba(128,128,128,0.35)",
      },
      hoverlabel: {
        bgcolor: "#ffffff",
        bordercolor: "#d1d5db",
        font: { color: "#111827", size: 12 },
      },
    },
  };
}

export default function Dashboard({ givens }) {
  const scorecard = useQuery({ query: "olympics", givens });
  const bySport = useQuery({ query: "by_sport_eval", givens });
  const byYear = useQuery({ query: "by_year_eval", givens });

  return (
    <div
      style={{
        maxWidth: 1160,
        margin: "0 auto",
        padding: 24,
        fontFamily: "var(--dash-font, system-ui, sans-serif)",
      }}
    >
      <PageTabs active="olympics" />
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, margin: "0 0 6px", lineHeight: 1.3 }}>
          Model B outperforms Model A across precision, recall, and lift—giving coaches 2.3× better odds than guessing
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: "var(--dash-muted, #6b7280)" }}>
          Evaluating which athlete entries to prioritize across 2000–2016 Olympic Games (trained on pre-2000 Games). Adjust the Model B score threshold, Team, or Games window below.
        </p>
      </header>

      <Controls>
        <ThresholdSlider />
        <Select given="EVAL_TEAM" />
        <Range given="EVAL_GAME_YEAR" min={2000} max={2016} />
      </Controls>

      {scorecard.error ? (
        <pre style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{scorecard.error}</pre>
      ) : (
        <KpiScorecard row={scorecard.rows?.[0]} loading={scorecard.loading} />
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))",
          gap: 16,
        }}
      >
        <PlotlyCard
          title={buildSportEvalTitle(bySport.rows, bySport.loading)}
          subtitle="Top 10 sports by evaluation sample size n (missing bars mean 0 entries flagged in that sport)."
          subtitleNote={MODEL_A_SUBTITLE_NOTE}
          rows={bySport.rows}
          loading={bySport.loading}
          error={bySport.error}
          buildFigure={buildSportFigure}
          height={440}
        />

        <PlotlyCard
          title="Model B leads Model A in every Games since 2000—peaking in Winter Games (34–40%) while Summer precision eases (34% to 31%)"
          subtitle="Precision by Olympic Games year from 2000 to 2016 (both Summer and Winter editions)."
          rows={byYear.rows}
          loading={byYear.loading}
          error={byYear.error}
          buildFigure={buildYearFigure}
          height={360}
        />
      </div>
    </div>
  );
}
