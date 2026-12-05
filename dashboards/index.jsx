import React from "react";

export default function Landing({ dashboards }) {
  const list = dashboards ?? (typeof window !== "undefined" ? window.__DASHBOARDS__ : []) ?? [];
  const primaryNames = new Set(["olympics", "olympics_history"]);
  const primary = list.filter((d) => primaryNames.has(d.name));

  return (
    <div
      style={{
        maxWidth: 920,
        margin: "0 auto",
        padding: 32,
        fontFamily: "var(--dash-font, system-ui, sans-serif)",
        color: "var(--dash-fg, #1a1a1a)",
      }}
    >
      <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>Olympics Analytics & Model Evaluation</h1>
      <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--dash-muted, #6b7280)" }}>
        Choose a dashboard page below to evaluate Model A vs. Model B for coach prioritization or explore the historical 1896–2016 Olympics dataset.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14, marginBottom: 28 }}>
        {primary.map((d) => (
          <a
            key={d.name}
            href={d.href}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              padding: "18px 20px",
              borderRadius: 10,
              border: "1px solid var(--dash-border, #d1d5db)",
              background: "var(--dash-panel-bg, #fff)",
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em", color: "#2563eb" }}>
              {d.name === "olympics" ? "Main Dashboard" : "Historical Exploration"}
            </span>
            <strong style={{ fontSize: 17 }}>{d.title || d.name}</strong>
            {d.description && (
              <span style={{ fontSize: 13, color: "var(--dash-muted, #6b7280)", lineHeight: 1.45 }}>
                {d.description}
              </span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
