import { useState, useMemo, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Area, AreaChart } from "recharts";

const RISK_COLORS = { A: "#22c55e", B: "#3b82f6", C: "#f59e0b", D: "#ef4444" };
const RISK_LABELS = { A: "Excellent", B: "Good", C: "Risky", D: "Dangerous" };
const SEVERITY_COLORS = { critical: "#ef4444", high: "#f97316", medium: "#eab308", low: "#3b82f6" };
const TREND_ICONS = { improving: "▲", declining: "▼", stable: "●" };
const TREND_COLORS = { improving: "#22c55e", declining: "#ef4444", stable: "#94a3b8" };

const TABS = [
  { id: "a1", label: "A1 — Score Distribution", icon: "📊" },
  { id: "a2", label: "A2 — Driver Profile", icon: "👤" },
  { id: "a3", label: "A3 — Fleet Comparison", icon: "⚖️" },
  { id: "a4", label: "A4 — Blacklist & Alerts", icon: "🚨" },
  { id: "a5", label: "A5 — Score Trends", icon: "📈" },
];

function classForScore(s) {
  if (s >= 80) return "A";
  if (s >= 60) return "B";
  if (s >= 40) return "C";
  return "D";
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 12,
      padding: "18px 20px",
      minWidth: 150,
      flex: 1,
    }}>
      <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: accent || "#f1f5f9", fontFamily: "'DM Mono', monospace" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function RiskBadge({ riskClass, size = "md" }) {
  const s = size === "lg" ? { fontSize: 18, padding: "6px 18px", borderRadius: 10 } : { fontSize: 12, padding: "2px 10px", borderRadius: 6 };
  return (
    <span style={{
      ...s,
      background: RISK_COLORS[riskClass] + "22",
      color: RISK_COLORS[riskClass],
      fontWeight: 700,
      border: `1px solid ${RISK_COLORS[riskClass]}44`,
      whiteSpace: "nowrap",
    }}>
      Class {riskClass} — {RISK_LABELS[riskClass]}
    </span>
  );
}

function ScoreGauge({ score, size = 120 }) {
  const r = size / 2 - 10;
  const circ = 2 * Math.PI * r;
  const pct = score / 100;
  const cls = classForScore(score);
  const color = RISK_COLORS[cls];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={8} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={8}
        strokeDasharray={`${circ * pct} ${circ * (1 - pct)}`}
        strokeDashoffset={circ * 0.25}
        strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.8s ease" }} />
      <text x={size/2} y={size/2 - 4} textAnchor="middle" fill={color} fontSize={size * 0.3} fontWeight={800} fontFamily="'DM Mono', monospace">{score}</text>
      <text x={size/2} y={size/2 + 16} textAnchor="middle" fill="#64748b" fontSize={11}>/100</text>
    </svg>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 14px", fontSize: 12 }}>
      <div style={{ color: "#94a3b8", marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || "#f1f5f9" }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</strong>
        </div>
      ))}
    </div>
  );
}

/* ============ A1 — Score Distribution ============ */
function ViewA1({ data }) {
  const { drivers, fleets } = data;
  const [selectedFleet, setSelectedFleet] = useState("ALL");
  const filtered = selectedFleet === "ALL" ? drivers : drivers.filter(d => d.fleet_id === selectedFleet);
  
  const histogram = useMemo(() => {
    const bins = Array.from({ length: 10 }, (_, i) => ({ range: `${i*10}-${i*10+9}`, count: 0, label: `${i*10}` }));
    filtered.forEach(d => {
      const idx = Math.min(Math.floor(d.current_score / 10), 9);
      bins[idx].count++;
    });
    return bins;
  }, [filtered]);

  const classDist = useMemo(() => {
    const counts = { A: 0, B: 0, C: 0, D: 0 };
    filtered.forEach(d => counts[d.risk_class]++);
    return Object.entries(counts).map(([k, v]) => ({ name: `Class ${k}`, value: v, key: k }));
  }, [filtered]);

  const avgScore = filtered.length ? (filtered.reduce((s, d) => s + d.current_score, 0) / filtered.length).toFixed(1) : 0;
  const classD_pct = filtered.length ? ((classDist.find(c => c.key === "D")?.value || 0) / filtered.length * 100).toFixed(1) : 0;

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Total Drivers" value={filtered.length} />
        <StatCard label="Average Score" value={avgScore} accent="#3b82f6" />
        <StatCard label="Class D (Dangerous)" value={`${classD_pct}%`} accent="#ef4444" sub={`${classDist.find(c=>c.key==="D")?.value || 0} drivers`} />
        <StatCard label="Blacklisted" value={filtered.filter(d => d.is_blacklisted).length} accent="#ef4444" />
      </div>

      <div style={{ marginBottom: 20, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "#64748b" }}>Filter Fleet:</span>
        {[{ id: "ALL", label: "All Fleets" }, ...fleets.map(f => ({ id: f.fleet_id, label: f.fleet_name.replace("SCG ", "").replace("True Leasing - ", "TL ").replace("TTK Logistics - ", "TTK ") }))].map(f => (
          <button key={f.id} onClick={() => setSelectedFleet(f.id)}
            style={{
              padding: "5px 14px", borderRadius: 20, fontSize: 12, cursor: "pointer", border: "1px solid",
              borderColor: selectedFleet === f.id ? "#3b82f6" : "#334155",
              background: selectedFleet === f.id ? "#3b82f620" : "transparent",
              color: selectedFleet === f.id ? "#60a5fa" : "#94a3b8",
            }}>{f.label}</button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24 }}>
        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Score Distribution Histogram</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={histogram} barSize={28}>
              <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={{ stroke: "#334155" }} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" name="Drivers" radius={[4, 4, 0, 0]}>
                {histogram.map((entry, i) => {
                  const mid = i * 10 + 5;
                  const cls = classForScore(mid);
                  return <Cell key={i} fill={RISK_COLORS[cls]} fillOpacity={0.75} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 8 }}>
            {Object.entries(RISK_COLORS).map(([k, c]) => (
              <span key={k} style={{ fontSize: 11, color: "#94a3b8", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: c, display: "inline-block" }} />
                Class {k}
              </span>
            ))}
          </div>
        </div>

        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Risk Class Breakdown</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={classDist} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" stroke="none">
                {classDist.map((c, i) => <Cell key={i} fill={RISK_COLORS[c.key]} fillOpacity={0.8} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
            {classDist.map(c => (
              <div key={c.key} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ color: RISK_COLORS[c.key] }}>{c.name} — {RISK_LABELS[c.key]}</span>
                <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{c.value} <span style={{ color: "#64748b", fontWeight: 400 }}>({filtered.length ? (c.value / filtered.length * 100).toFixed(0) : 0}%)</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24, fontSize: 12, color: "#64748b", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: 8, padding: "12px 16px" }}>
        <strong style={{ color: "#fca5a5" }}>Insight:</strong> Class D drivers represent {classD_pct}% of this fleet but are estimated to cause <strong style={{ color: "#fca5a5" }}>4.2× more unsafe events</strong> per 1,000 km than Class A drivers. Targeting Class D for retraining can reduce fleet accident costs by 5–15%.
      </div>
    </div>
  );
}

/* ============ A2 — Driver Profile Card ============ */
function ViewA2({ data }) {
  const { drivers, fleets } = data;
  const [selectedId, setSelectedId] = useState(drivers[0]?.driver_id);
  const [search, setSearch] = useState("");
  const driver = drivers.find(d => d.driver_id === selectedId);
  const fleet = fleets.find(f => f.fleet_id === driver?.fleet_id);

  const searchResults = search.length > 0
    ? drivers.filter(d => d.full_name_en.toLowerCase().includes(search.toLowerCase()) || d.full_name_th.includes(search) || d.driver_id.toLowerCase().includes(search.toLowerCase())).slice(0, 8)
    : drivers.slice(0, 8);

  const radarData = driver ? [
    { factor: "Braking", value: driver.risk_factors.harsh_braking_pct, max: 50 },
    { factor: "Accel", value: driver.risk_factors.harsh_accel_pct, max: 50 },
    { factor: "Cornering", value: driver.risk_factors.harsh_cornering_pct, max: 50 },
    { factor: "Speeding", value: driver.risk_factors.speeding_pct, max: 50 },
    { factor: "Night", value: driver.risk_factors.night_driving_pct, max: 60 },
    { factor: "Idle", value: driver.risk_factors.engine_idle_pct, max: 50 },
  ] : [];

  if (!driver) return <div style={{ color: "#64748b" }}>No driver data available.</div>;

  const trendColor = TREND_COLORS[driver.score_trend];
  const scoreDelta = driver.current_score - driver.previous_month_score;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 24 }}>
      <div>
        <input
          type="text" placeholder="Search driver..." value={search} onChange={e => setSearch(e.target.value)}
          style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: "1px solid #334155", background: "#0f172a", color: "#e2e8f0", fontSize: 13, marginBottom: 12, boxSizing: "border-box" }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 500, overflowY: "auto" }}>
          {searchResults.map(d => (
            <button key={d.driver_id} onClick={() => setSelectedId(d.driver_id)}
              style={{
                display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 8, border: "1px solid",
                borderColor: selectedId === d.driver_id ? "#3b82f6" : "transparent",
                background: selectedId === d.driver_id ? "#3b82f612" : "rgba(255,255,255,0.02)",
                color: "#e2e8f0", cursor: "pointer", textAlign: "left", fontSize: 12, width: "100%",
              }}>
              <div>
                <div style={{ fontWeight: 600 }}>{d.full_name_en}</div>
                <div style={{ color: "#64748b", fontSize: 11 }}>{d.driver_id} • {d.full_name_th}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: RISK_COLORS[d.risk_class], fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>{d.current_score}</span>
                {d.is_blacklisted && <span style={{ background: "#ef444430", color: "#ef4444", fontSize: 9, padding: "1px 5px", borderRadius: 4 }}>BAN</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ display: "flex", gap: 24, marginBottom: 24, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <ScoreGauge score={driver.current_score} size={130} />
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9" }}>{driver.full_name_en}</div>
              <div style={{ fontSize: 14, color: "#94a3b8", marginBottom: 8 }}>{driver.full_name_th}</div>
              <RiskBadge riskClass={driver.risk_class} size="lg" />
              <div style={{ marginTop: 8, fontSize: 13, color: trendColor, display: "flex", alignItems: "center", gap: 6 }}>
                <span>{TREND_ICONS[driver.score_trend]}</span>
                <span style={{ fontWeight: 600 }}>{driver.score_trend}</span>
                <span style={{ color: "#64748b" }}>({scoreDelta >= 0 ? "+" : ""}{scoreDelta} vs last month)</span>
              </div>
              {driver.is_blacklisted && (
                <div style={{ marginTop: 8, background: "#ef444418", border: "1px solid #ef444444", borderRadius: 6, padding: "6px 12px", fontSize: 12, color: "#fca5a5" }}>
                  ⛔ BLACKLISTED — {driver.blacklist_reason?.replace(/_/g, " ")}
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 24 }}>
          <StatCard label="Fleet" value={fleet?.fleet_name?.split(" - ")[0] || "—"} sub={fleet?.vehicle_type} />
          <StatCard label="Distance (6M)" value={`${(driver.total_distance_km_6m / 1000).toFixed(1)}K`} sub="kilometers" />
          <StatCard label="Trips (6M)" value={driver.total_trips_6m} />
          <StatCard label="Unsafe Events (30D)" value={driver.unsafe_events_30d} accent={driver.unsafe_events_30d > 8 ? "#ef4444" : driver.unsafe_events_30d > 4 ? "#f59e0b" : "#22c55e"} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Risk Factor Radar</div>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="factor" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 60]} />
                <Radar name="Risk %" dataKey="value" stroke={RISK_COLORS[driver.risk_class]} fill={RISK_COLORS[driver.risk_class]} fillOpacity={0.25} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
            <div style={{ fontSize: 11, color: "#64748b", textAlign: "center" }}>Higher = more risky behavior detected</div>
          </div>

          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>6-Month Score Trend</div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={driver.monthly_scores}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={RISK_COLORS[driver.risk_class]} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={RISK_COLORS[driver.risk_class]} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="score" stroke={RISK_COLORS[driver.risk_class]} fill="url(#scoreGrad)" strokeWidth={2.5} name="Score" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {driver.unsafe_events_detail?.length > 0 && (
          <div style={{ marginTop: 20, background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 12 }}>Recent Unsafe Events</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #334155" }}>
                    {["Event", "Timestamp", "Location", "Speed"].map(h => (
                      <th key={h} style={{ textAlign: "left", padding: "8px 12px", color: "#64748b", fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {driver.unsafe_events_detail.map((ev, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #1e293b" }}>
                      <td style={{ padding: "8px 12px", color: "#f59e0b" }}>{ev.event_type.replace(/_/g, " ")}</td>
                      <td style={{ padding: "8px 12px", color: "#94a3b8" }}>{new Date(ev.timestamp).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                      <td style={{ padding: "8px 12px", color: "#e2e8f0" }}>{ev.location_name_en}</td>
                      <td style={{ padding: "8px 12px", color: "#ef4444", fontFamily: "'DM Mono', monospace" }}>{ev.speed_at_event_kmh} km/h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 16 }}>
          <div style={{ fontSize: 12, color: "#64748b", background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: 10 }}>
            <span style={{ color: "#94a3b8" }}>Age:</span> <strong style={{ color: "#e2e8f0" }}>{driver.age}</strong>
          </div>
          <div style={{ fontSize: 12, color: "#64748b", background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: 10 }}>
            <span style={{ color: "#94a3b8" }}>License:</span> <strong style={{ color: "#e2e8f0" }}>{driver.license_type}</strong>
          </div>
          <div style={{ fontSize: 12, color: "#64748b", background: "rgba(255,255,255,0.02)", borderRadius: 8, padding: 10 }}>
            <span style={{ color: "#94a3b8" }}>Experience:</span> <strong style={{ color: "#e2e8f0" }}>{driver.years_experience} years</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============ A3 — Fleet Comparison ============ */
function ViewA3({ data }) {
  const { fleets } = data;
  const [compareIds, setCompareIds] = useState(fleets.length >= 2 ? [fleets[0].fleet_id, fleets[fleets.length - 1].fleet_id] : fleets.map(f => f.fleet_id));

  const toggle = (id) => {
    setCompareIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 4 ? [...prev, id] : prev);
  };

  const selected = fleets.filter(f => compareIds.includes(f.fleet_id));
  const LINE_COLORS = ["#60a5fa", "#f472b6", "#34d399", "#fbbf24"];

  const trendData = useMemo(() => {
    if (!selected.length) return [];
    return selected[0].monthly_scores.map((m, i) => {
      const row = { month: m.month.slice(5) };
      selected.forEach((f, fi) => { row[f.fleet_id] = f.monthly_scores[i]?.avg_score || 0; });
      return row;
    });
  }, [selected]);

  const comparisonBars = selected.map(f => ({
    name: f.fleet_name.split(" - ")[0],
    avg_score: f.avg_score,
    unsafe_per_1000km: f.unsafe_events_per_1000km,
    vehicles: f.vehicle_count,
    pct_D: f.risk_distribution.D / f.vehicle_count * 100,
  }));

  return (
    <div>
      <div style={{ marginBottom: 20, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "#64748b" }}>Select fleets to compare (max 4):</span>
        {fleets.map((f, i) => (
          <button key={f.fleet_id} onClick={() => toggle(f.fleet_id)}
            style={{
              padding: "6px 14px", borderRadius: 20, fontSize: 12, cursor: "pointer",
              border: `1px solid ${compareIds.includes(f.fleet_id) ? LINE_COLORS[compareIds.indexOf(f.fleet_id)] || "#3b82f6" : "#334155"}`,
              background: compareIds.includes(f.fleet_id) ? (LINE_COLORS[compareIds.indexOf(f.fleet_id)] || "#3b82f6") + "18" : "transparent",
              color: compareIds.includes(f.fleet_id) ? LINE_COLORS[compareIds.indexOf(f.fleet_id)] || "#60a5fa" : "#94a3b8",
            }}>
            {f.fleet_name.replace("SCG ", "").replace("True Leasing - ", "TL ").replace("TTK Logistics - ", "TTK ")}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: `repeat(${selected.length}, 1fr)`, gap: 16, marginBottom: 24 }}>
        {selected.map((f, fi) => (
          <div key={f.fleet_id} style={{
            background: "rgba(255,255,255,0.03)", border: `1px solid ${LINE_COLORS[fi]}33`, borderRadius: 12, padding: 20,
            borderTop: `3px solid ${LINE_COLORS[fi]}`,
          }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 }}>{f.fleet_name}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 16 }}>{f.vehicle_type} • {f.base_province} • {f.vehicle_count} vehicles</div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <ScoreGauge score={Math.round(f.avg_score)} size={100} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12 }}>
              {Object.entries(f.risk_distribution).map(([cls, cnt]) => (
                <div key={cls} style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: RISK_COLORS[cls] }}>Class {cls}</span>
                  <span style={{ color: "#e2e8f0", fontFamily: "'DM Mono', monospace" }}>{cnt} <span style={{ color: "#475569" }}>({(cnt / f.vehicle_count * 100).toFixed(0)}%)</span></span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: "#94a3b8", display: "flex", justifyContent: "space-between" }}>
              <span>Unsafe/1000km</span>
              <span style={{ color: f.unsafe_events_per_1000km > 5 ? "#ef4444" : f.unsafe_events_per_1000km > 2.5 ? "#f59e0b" : "#22c55e", fontWeight: 700 }}>
                {f.unsafe_events_per_1000km}
              </span>
            </div>
            <div style={{ marginTop: 6, fontSize: 12, color: "#94a3b8", display: "flex", justifyContent: "space-between" }}>
              <span>Trend</span>
              <span style={{ color: TREND_COLORS[f.trend_direction] }}>{TREND_ICONS[f.trend_direction]} {f.trend_direction}</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Score Trend Comparison (6 Months)</div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis domain={[20, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Legend formatter={(v) => { const f = selected.find(s => s.fleet_id === v); return f ? f.fleet_name.split(" - ")[0] : v; }} />
            {selected.map((f, fi) => (
              <Line key={f.fleet_id} type="monotone" dataKey={f.fleet_id} stroke={LINE_COLORS[fi]} strokeWidth={2.5} dot={{ r: 4, fill: LINE_COLORS[fi] }} name={f.fleet_id} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {selected.length >= 2 && (
        <div style={{ marginTop: 16, fontSize: 12, color: "#64748b", background: "rgba(59,130,246,0.06)", border: "1px solid rgba(59,130,246,0.15)", borderRadius: 8, padding: "12px 16px" }}>
          <strong style={{ color: "#93c5fd" }}>Comparison Insight:</strong> {
            (() => {
              const sorted = [...selected].sort((a, b) => b.avg_score - a.avg_score);
              const best = sorted[0], worst = sorted[sorted.length - 1];
              const gap = (best.avg_score - worst.avg_score).toFixed(1);
              return `${best.fleet_name.split(" - ")[0]} outscores ${worst.fleet_name.split(" - ")[0]} by ${gap} points. The lower-scored fleet has ${((worst.risk_distribution.D / worst.vehicle_count) * 100).toFixed(0)}% Class D drivers vs ${((best.risk_distribution.D / best.vehicle_count) * 100).toFixed(0)}% — representing a significant difference in expected claim cost.`;
            })()
          }
        </div>
      )}
    </div>
  );
}

/* ============ A4 — Blacklist & Alerts ============ */
function ViewA4({ data }) {
  const { drivers, fleets, alerts = [] } = data;
  const blacklisted = drivers.filter(d => d.is_blacklisted);
  const classD = drivers.filter(d => d.risk_class === "D" && !d.is_blacklisted);

  const syntheticAlerts = useMemo(() => {
    if (alerts.length > 0) return alerts;
    const result = [];
    let idx = 0;
    blacklisted.forEach(d => {
      result.push({
        alert_id: `ALT-${String(++idx).padStart(4, "0")}`, driver_id: d.driver_id, fleet_id: d.fleet_id,
        alert_type: "score_threshold_breach", severity: "critical",
        message_en: `${d.full_name_en} scored below 35 for consecutive weeks. Auto-flagged.`,
        triggered_at: "2026-02-28T09:15:00+07:00", current_score: d.current_score, acknowledged: false, action_taken: null,
      });
    });
    classD.forEach(d => {
      result.push({
        alert_id: `ALT-${String(++idx).padStart(4, "0")}`, driver_id: d.driver_id, fleet_id: d.fleet_id,
        alert_type: d.unsafe_events_30d > 8 ? "unsafe_event_spike" : "rapid_score_decline", severity: "high",
        message_en: `${d.full_name_en} — ${d.unsafe_events_30d} unsafe events in 30 days. Score: ${d.current_score}`,
        triggered_at: "2026-02-27T14:30:00+07:00", current_score: d.current_score, acknowledged: false, action_taken: null,
      });
    });
    drivers.filter(d => d.risk_class === "C" && d.unsafe_events_30d > 6).slice(0, 5).forEach(d => {
      result.push({
        alert_id: `ALT-${String(++idx).padStart(4, "0")}`, driver_id: d.driver_id, fleet_id: d.fleet_id,
        alert_type: "speeding_repeat", severity: "medium",
        message_en: `${d.full_name_en} — elevated unsafe events (${d.unsafe_events_30d}) detected.`,
        triggered_at: "2026-02-25T11:00:00+07:00", current_score: d.current_score, acknowledged: false, action_taken: null,
      });
    });
    return result;
  }, [alerts, blacklisted, classD, drivers]);

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Active Alerts" value={syntheticAlerts.length} accent="#f59e0b" />
        <StatCard label="Blacklisted Drivers" value={blacklisted.length} accent="#ef4444" />
        <StatCard label="Class D (Watch List)" value={classD.length} accent="#ef4444" sub="Not yet blacklisted" />
        <StatCard label="Critical Alerts" value={syntheticAlerts.filter(a => a.severity === "critical").length} accent="#ef4444" />
      </div>

      {blacklisted.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#fca5a5", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 20 }}>⛔</span> Blacklisted Drivers
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {blacklisted.map(d => {
              const fl = fleets.find(f => f.fleet_id === d.fleet_id);
              return (
                <div key={d.driver_id} style={{
                  background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: 16,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>{d.full_name_en}</div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{d.full_name_th} • {d.driver_id}</div>
                    </div>
                    <ScoreGauge score={d.current_score} size={56} />
                  </div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 8 }}>Fleet: {fl?.fleet_name || d.fleet_id}</div>
                  <div style={{ fontSize: 11, color: "#ef4444", marginTop: 6, background: "#ef444412", padding: "4px 8px", borderRadius: 4 }}>
                    Reason: {d.blacklist_reason?.replace(/_/g, " ") || "Score below threshold"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div style={{ fontSize: 16, fontWeight: 700, color: "#e2e8f0", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 20 }}>🔔</span> Alert Feed
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {syntheticAlerts.map(a => (
            <div key={a.alert_id} style={{
              display: "flex", alignItems: "center", gap: 16, padding: "14px 18px", borderRadius: 10,
              background: "rgba(255,255,255,0.03)", border: `1px solid ${SEVERITY_COLORS[a.severity]}33`,
              borderLeft: `4px solid ${SEVERITY_COLORS[a.severity]}`,
            }}>
              <div style={{
                width: 10, height: 10, borderRadius: "50%", background: SEVERITY_COLORS[a.severity],
                boxShadow: `0 0 8px ${SEVERITY_COLORS[a.severity]}66`,
                flexShrink: 0,
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: "#e2e8f0" }}>{a.message_en}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  {a.alert_type.replace(/_/g, " ")} • {new Date(a.triggered_at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <span style={{
                  fontSize: 11, padding: "3px 10px", borderRadius: 12,
                  background: SEVERITY_COLORS[a.severity] + "22", color: SEVERITY_COLORS[a.severity], fontWeight: 600,
                }}>{a.severity}</span>
                {a.action_taken && (
                  <div style={{ fontSize: 10, color: "#22c55e", marginTop: 4 }}>✓ {a.action_taken.replace(/_/g, " ")}</div>
                )}
              </div>
            </div>
          ))}
          {syntheticAlerts.length === 0 && (
            <div style={{ color: "#64748b", fontSize: 13, textAlign: "center", padding: 40 }}>No alerts generated. Load data with Class C/D drivers to see alerts.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============ A5 — Score Trends ============ */
function ViewA5({ data }) {
  const { drivers, fleets } = data;
  const improving = drivers.filter(d => d.score_trend === "improving");
  const declining = drivers.filter(d => d.score_trend === "declining");
  const stable = drivers.filter(d => d.score_trend === "stable");

  const biggestGainers = [...drivers].sort((a, b) => {
    const aGain = a.monthly_scores[a.monthly_scores.length - 1]?.score - a.monthly_scores[0]?.score;
    const bGain = b.monthly_scores[b.monthly_scores.length - 1]?.score - b.monthly_scores[0]?.score;
    return bGain - aGain;
  }).slice(0, 5);

  const biggestDecliners = [...drivers].sort((a, b) => {
    const aGain = a.monthly_scores[a.monthly_scores.length - 1]?.score - a.monthly_scores[0]?.score;
    const bGain = b.monthly_scores[b.monthly_scores.length - 1]?.score - b.monthly_scores[0]?.score;
    return aGain - bGain;
  }).slice(0, 5);

  const trendPie = [
    { name: "Improving", value: improving.length, color: "#22c55e" },
    { name: "Stable", value: stable.length, color: "#64748b" },
    { name: "Declining", value: declining.length, color: "#ef4444" },
  ];

  const fleetTrendData = useMemo(() => {
    if (!fleets.length) return [];
    return fleets[0].monthly_scores.map((m, i) => {
      const row = { month: m.month.slice(5) };
      fleets.forEach(f => { row[f.fleet_id] = f.monthly_scores[i]?.avg_score || 0; });
      return row;
    });
  }, [fleets]);

  const FCOLORS = ["#60a5fa", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#fb923c"];

  const renderDriverRow = (d, showDelta) => {
    const delta = d.monthly_scores[d.monthly_scores.length - 1]?.score - d.monthly_scores[0]?.score;
    const fl = fleets.find(f => f.fleet_id === d.fleet_id);
    return (
      <div key={d.driver_id} style={{
        display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 8,
        background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)",
      }}>
        <ScoreGauge score={d.current_score} size={44} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.full_name_en}</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>{fl?.fleet_name?.split(" - ")[0] || d.fleet_id}</div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: delta >= 0 ? "#22c55e" : "#ef4444", fontFamily: "'DM Mono', monospace" }}>
            {delta >= 0 ? "+" : ""}{delta}
          </div>
          <div style={{ fontSize: 10, color: "#64748b" }}>6-month Δ</div>
        </div>
        <div style={{ width: 100, height: 36, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={d.monthly_scores}>
              <Line type="monotone" dataKey="score" stroke={delta >= 0 ? "#22c55e" : "#ef4444"} strokeWidth={1.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Improving" value={improving.length} accent="#22c55e" sub={`${(improving.length / drivers.length * 100).toFixed(0)}% of fleet`} />
        <StatCard label="Stable" value={stable.length} accent="#94a3b8" />
        <StatCard label="Declining" value={declining.length} accent="#ef4444" sub={`${(declining.length / drivers.length * 100).toFixed(0)}% of fleet`} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Fleet Score Trends (All Fleets)</div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={fleetTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[20, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              {fleets.map((f, i) => (
                <Line key={f.fleet_id} type="monotone" dataKey={f.fleet_id} stroke={FCOLORS[i]} strokeWidth={2} dot={{ r: 3 }}
                  name={f.fleet_name.split(" - ")[0]} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 20, border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 16 }}>Trend Distribution</div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={trendPie} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value" stroke="none">
                {trendPie.map((c, i) => <Cell key={i} fill={c.color} fillOpacity={0.8} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 8, fontSize: 12 }}>
            {trendPie.map(t => (
              <span key={t.name} style={{ color: t.color, display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: t.color, display: "inline-block" }} />
                {t.name} ({t.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#22c55e", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
            <span>▲</span> Top 5 Most Improved
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {biggestGainers.map(d => renderDriverRow(d, true))}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#ef4444", marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
            <span>▼</span> Top 5 Biggest Declines
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {biggestDecliners.map(d => renderDriverRow(d, true))}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20, fontSize: 12, color: "#64748b", background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.15)", borderRadius: 8, padding: "12px 16px" }}>
        <strong style={{ color: "#86efac" }}>Trend Insight:</strong> {improving.length} drivers ({(improving.length / drivers.length * 100).toFixed(0)}%) show sustained improvement over 6 months — evidence that ongoing driver scoring and feedback programs deliver measurable safety gains. This is the renewal value proposition: the score is a living product.
      </div>
    </div>
  );
}

/* ============ MAIN APP ============ */
export default function App() {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("a1");
  const [fileName, setFileName] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback((file) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result);
        if (!json.drivers || !json.fleets) { alert("Invalid format: missing 'drivers' or 'fleets' keys."); return; }
        setData(json);
      } catch (err) { alert("Failed to parse JSON: " + err.message); }
    };
    reader.readAsText(file);
  }, []);

  if (!data) {
    return (
      <div style={{
        minHeight: "100vh", background: "#0a0f1a", display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: "#e2e8f0",
      }}>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <div style={{ textAlign: "center", maxWidth: 520 }}>
          <div style={{ fontSize: 40, fontWeight: 800, background: "linear-gradient(135deg, #60a5fa, #34d399)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", marginBottom: 8 }}>
            Driver Score API
          </div>
          <div style={{ fontSize: 16, color: "#64748b", marginBottom: 40 }}>Mobility Insight — Showroom Demo</div>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
            onClick={() => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json"; inp.onchange = (e) => handleFile(e.target.files[0]); inp.click(); }}
            style={{
              border: `2px dashed ${dragOver ? "#60a5fa" : "#334155"}`,
              borderRadius: 16, padding: "48px 32px", cursor: "pointer",
              background: dragOver ? "rgba(96,165,250,0.06)" : "rgba(255,255,255,0.02)",
              transition: "all 0.2s",
            }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📂</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#e2e8f0" }}>Drop JSON file here or click to upload</div>
            <div style={{ fontSize: 13, color: "#64748b", marginTop: 8 }}>Accepts mobility_insight_*.json files</div>
          </div>
          <div style={{ marginTop: 32, fontSize: 12, color: "#475569" }}>
            Expected format: <code style={{ background: "#1e293b", padding: "2px 8px", borderRadius: 4 }}>{"{ meta, fleets[], drivers[], alerts[]? }"}</code>
          </div>
        </div>
      </div>
    );
  }

  const views = { a1: ViewA1, a2: ViewA2, a3: ViewA3, a4: ViewA4, a5: ViewA5 };
  const ActiveView = views[activeTab];

  return (
    <div style={{
      minHeight: "100vh", background: "#0a0f1a",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: "#e2e8f0",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />

      <header style={{
        borderBottom: "1px solid #1e293b", padding: "0 28px",
        display: "flex", alignItems: "center", justifyContent: "space-between", height: 56,
        background: "rgba(10,15,26,0.85)", backdropFilter: "blur(12px)",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 18, fontWeight: 800, background: "linear-gradient(135deg, #60a5fa, #34d399)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>MI</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#94a3b8" }}>Driver Score API</div>
          <div style={{ fontSize: 11, color: "#475569", background: "#1e293b", padding: "2px 8px", borderRadius: 4 }}>v{data.meta?.score_version || "1.0"}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12, color: "#64748b" }}>
          <span>{data.drivers.length} drivers • {data.fleets.length} fleets</span>
          <span style={{ color: "#475569" }}>|</span>
          <span>{fileName}</span>
          <button onClick={() => { setData(null); setFileName(""); }} style={{
            padding: "4px 12px", borderRadius: 6, border: "1px solid #334155", background: "transparent", color: "#94a3b8", fontSize: 11, cursor: "pointer",
          }}>Change File</button>
        </div>
      </header>

      <nav style={{
        borderBottom: "1px solid #1e293b", padding: "0 28px",
        display: "flex", gap: 0, background: "rgba(10,15,26,0.6)",
        overflowX: "auto",
      }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "14px 20px", fontSize: 13, cursor: "pointer", border: "none", background: "transparent",
              color: activeTab === tab.id ? "#f1f5f9" : "#64748b",
              borderBottom: activeTab === tab.id ? "2px solid #60a5fa" : "2px solid transparent",
              fontWeight: activeTab === tab.id ? 700 : 400,
              whiteSpace: "nowrap", transition: "all 0.15s",
            }}>
            <span style={{ marginRight: 6 }}>{tab.icon}</span>{tab.label}
          </button>
        ))}
      </nav>

      <main style={{ padding: "28px 28px 48px", maxWidth: 1280, margin: "0 auto" }}>
        <ActiveView data={data} />
      </main>

      <footer style={{ borderTop: "1px solid #1e293b", padding: "16px 28px", textAlign: "center", fontSize: 11, color: "#334155" }}>
        Mobility Insight © 2026 — Confidential Showroom Demo — {data.meta?.scoring_period || ""}
      </footer>
    </div>
  );
}
