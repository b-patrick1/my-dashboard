import React, { useEffect, useState } from "react";
import { Controls, Range, Select, useGiven } from "@malloyyo/dashboard";

export const ACTION_TITLE =
  "Model B beats Model A where both flag entries and is the only rule flagging entries in the other top sports";

export const SUBTITLE =
  "Precision (% of flagged evaluation entries winning a medal) across the 10 largest sports in Games 2000–2016, ordered by sample size n. Missing bars indicate 0 entries flagged.";

export const MODEL_A_SUBTITLE_NOTE =
  "Model A flags only its ten preselected sports (highest pre-2000 medal rate), so gray bars appear only where it flags entries.";

function pluralizeTopSports(count) {
  return count === 1 ? "top sport" : "top sports";
}

function pluralizeOtherSports(count) {
  return count === 1 ? "other top sport" : "others";
}

/**
 * Compute the sport-comparison action title directly from query result rows.
 */
export function buildSportEvalTitle(rows, loading = false) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return loading
      ? "Evaluating Model A vs. Model B across top sports…"
      : "No top sports match the selected evaluation filters";
  }

  const both = rows.filter((r) => r.a_precision != null && r.b_precision != null);
  const bWins = both.filter((r) => Number(r.b_precision) > Number(r.a_precision));
  const ties = both.filter((r) => Number(r.b_precision) === Number(r.a_precision));
  const onlyB = rows.filter((r) => r.a_precision == null && r.b_precision != null);
  const onlyBZero = onlyB.filter((r) => Number(r.b_precision) === 0);
  const onlyBPositive = onlyB.length - onlyBZero.length;
  const onlyA = rows.filter((r) => r.a_precision != null && r.b_precision == null);

  const zeroNote =
    onlyBZero.length > 0
      ? ` (${onlyBPositive} above 0%, ${onlyBZero.length} at 0.0%)`
      : "";

  if (both.length === 0) {
    if (onlyB.length > 0) {
      return `Model B is the only rule flagging entries in ${onlyB.length} ${pluralizeOtherSports(onlyB.length)}${zeroNote} (no top sport has both rules flagging)`;
    }
    if (onlyA.length > 0) {
      return `Model A is the only rule flagging entries in ${onlyA.length} ${pluralizeOtherSports(onlyA.length)}`;
    }
    return "Neither rule flags entries in any of these top sports";
  }

  let bothClause;
  let modelBIsSubject = true;
  if (bWins.length === both.length) {
    bothClause =
      both.length === 1
        ? "Model B beats Model A in the 1 top sport where both flag entries"
        : `Model B beats Model A in all ${both.length} top sports where both flag entries`;
  } else if (bWins.length > 0) {
    bothClause = `Model B beats Model A in ${bWins.length} of ${both.length} ${pluralizeTopSports(both.length)} where both flag entries`;
  } else if (ties.length === both.length) {
    bothClause =
      both.length === 1
        ? "Model B ties Model A in the 1 top sport where both flag entries"
        : `Model B ties Model A in all ${both.length} top sports where both flag entries`;
  } else {
    modelBIsSubject = false;
    bothClause = `Model A leads Model B in ${both.length} ${pluralizeTopSports(both.length)} where both flag entries`;
  }

  if (onlyB.length > 0) {
    const connector = modelBIsSubject
      ? " and is the only rule flagging entries in "
      : ", while Model B is the only rule flagging entries in ";
    return `${bothClause}${connector}${onlyB.length} ${pluralizeOtherSports(onlyB.length)}${zeroNote}`;
  }

  if (onlyA.length > 0) {
    return `${bothClause}, while Model A is the only rule flagging entries in ${onlyA.length} ${pluralizeOtherSports(onlyA.length)}`;
  }

  return bothClause;
}

export const COLORS = {
  modelA: "#9ca3af",
  modelB: "#2563eb",
};

export const SMALL_N_THRESHOLD = 30;

export function formatPct(val) {
  if (val == null || Number.isNaN(Number(val))) return "Not flagged";
  return `${(Number(val) * 100).toFixed(1)}%`;
}

export function formatGapPp(val) {
  if (val == null || Number.isNaN(Number(val))) return "— (requires both models)";
  const pp = Number(val) * 100;
  const sign = pp >= 0 ? "+" : "";
  return `${sign}${pp.toFixed(1)} pp`;
}

export function formatNumber(val) {
  if (val == null || Number.isNaN(Number(val))) return "0";
  return Number(val).toLocaleString();
}

export function getSmallSampleNote(n) {
  return Number(n) < SMALL_N_THRESHOLD
    ? `Small sample (n = ${formatNumber(n)} < ${SMALL_N_THRESHOLD}) — precision ratio may be noisy`
    : "";
}

export function ThresholdSlider() {
  const { value, set, spec } = useGiven("B_THRESHOLD");
  const current = value == null || value === "" ? 0.25 : Number(value);
  const [draft, setDraft] = useState(current);
  useEffect(() => setDraft(current), [current]);

  const commit = () => {
    const rounded = Math.round(draft * 100) / 100;
    if (rounded !== current) set(rounded);
  };

  return React.createElement(
    "div",
    { style: { minWidth: 190 } },
    React.createElement(
      "div",
      {
        style: {
          color: "var(--dash-muted, #888)",
          marginBottom: 4,
          fontSize: 11,
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: ".03em",
        },
      },
      `${spec?.tags?.label ?? "Model B Threshold"}: `,
      React.createElement(
        "strong",
        { style: { color: "var(--dash-fg, #1a1a1a)" } },
        draft.toFixed(2),
      ),
    ),
    React.createElement("input", {
      type: "range",
      min: 0.05,
      max: 0.60,
      step: 0.01,
      value: draft,
      onChange: (e) => setDraft(Number(e.target.value)),
      onMouseUp: commit,
      onTouchEnd: commit,
      onKeyUp: commit,
      onBlur: commit,
      style: { width: 170, accentColor: "var(--dash-accent, #2563eb)", cursor: "pointer" },
    }),
    React.createElement(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          width: 170,
          fontSize: 10,
          color: "var(--dash-muted, #888)",
        },
      },
      React.createElement("span", null, "0.05"),
      React.createElement("span", null, "0.60"),
    ),
  );
}

export function PageTabs({ active }) {
  const list = typeof window !== "undefined" ? window.__DASHBOARDS__ || [] : [];
  const pages = [
    { name: "olympics", label: "Model Evaluation (Coach View)", fallbackHref: "?d=olympics" },
    { name: "olympics_history", label: "Olympics History (1896–2016)", fallbackHref: "?d=olympics_history" },
  ];

  return React.createElement(
    "nav",
    {
      "aria-label": "Dashboard pages",
      style: {
        display: "flex",
        gap: 8,
        flexWrap: "wrap",
        marginBottom: 16,
        paddingBottom: 10,
        borderBottom: "1px solid var(--dash-border, #e5e7eb)",
      },
    },
    pages.map((p) => {
      const isCurrent = p.name === active;
      const match = list.find((d) => d && d.name === p.name);
      const href = match?.href ?? p.fallbackHref;
      if (isCurrent) {
        return React.createElement(
          "span",
          {
            key: p.name,
            style: {
              padding: "7px 14px",
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              background: "var(--dash-accent, #2563eb)",
              color: "var(--dash-accent-fg, #fff)",
            },
          },
          p.label,
        );
      }
      return React.createElement(
        "a",
        {
          key: p.name,
          href,
          style: {
            padding: "7px 14px",
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 500,
            textDecoration: "none",
            background: "var(--dash-controls-bg, #f3f4f6)",
            color: "var(--dash-fg, #1a1a1a)",
            border: "1px solid var(--dash-border, #e5e7eb)",
          },
        },
        p.label,
      );
    }),
  );
}

export function EvalDashboardLayout({ title = ACTION_TITLE, subtitle = SUBTITLE, subtitleNote = MODEL_A_SUBTITLE_NOTE, children }) {
  return React.createElement(
    "div",
    {
      style: {
        maxWidth: 960,
        margin: "0 auto",
        padding: 24,
        fontFamily: "var(--dash-font, system-ui, sans-serif)",
      },
    },
    React.createElement(
      "h1",
      { style: { fontSize: 20, margin: "0 0 6px", lineHeight: 1.3 } },
      title,
    ),
    React.createElement(
      "p",
      { style: { margin: subtitleNote ? "0 0 4px" : "0 0 16px", fontSize: 13, color: "var(--dash-muted, #6b7280)" } },
      subtitle,
    ),
    subtitleNote
      ? React.createElement(
          "p",
          { style: { margin: "0 0 16px", fontSize: 13, color: "var(--dash-muted, #6b7280)" } },
          subtitleNote,
        )
      : null,
    React.createElement(
      Controls,
      null,
      React.createElement(ThresholdSlider),
      React.createElement(Select, { given: "EVAL_TEAM" }),
      React.createElement(Range, { given: "EVAL_GAME_YEAR", min: 2000, max: 2016 }),
    ),
    React.createElement(
      "div",
      {
        style: {
          background: "var(--dash-panel-bg, #fff)",
          border: "1px solid var(--dash-border, #e5e7eb)",
          borderRadius: "var(--dash-radius, 8px)",
          padding: 16,
        },
      },
      children,
    ),
  );
}
