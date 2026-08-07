import React from "react";
import {
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetDepartmentBreakdown, getGetDepartmentBreakdownQueryKey,
  useGetRoleBreakdown, getGetRoleBreakdownQueryKey,
  useGetRecentStaff, getGetRecentStaffQueryKey,
} from "@workspace/api-client-react";
import { Users, Building2, Shield, CalendarDays, TrendingUp, Activity, Sparkles, Zap, Layers } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth";
import sharazherLogo from "@assets/image_6483441-removebg-preview_1785824504940.png";

const ku: React.CSSProperties = { fontFamily: "'Noto Kufi Arabic', sans-serif" };

const CHART_COLORS = ["#60a5fa", "#34d399", "#fbbf24", "#f87171", "#a78bfa", "#22d3ee"];

/* ── Stat Card ── */
function StatCard({
  label, sublabel, value, loading, icon: Icon, accentColor, glowColor, delay = 0, note,
}: {
  label: string; sublabel: string; value?: number | string; loading?: boolean;
  icon: React.ElementType; accentColor: string; glowColor: string; delay?: number;
  note?: { text: string; when: (v: number) => boolean };
}) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:scale-[1.02] cursor-default slide-up"
      style={{
        animationDelay: `${delay}ms`,
        background: "linear-gradient(135deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.02) 100%)",
        border: "1px solid rgba(255,255,255,0.08)",
        backdropFilter: "blur(12px)",
        boxShadow: `0 0 0 1px rgba(255,255,255,0.03), 0 8px 32px rgba(0,0,0,0.3)`,
      }}
    >
      {/* Background glow */}
      <div
        className="absolute -top-4 -right-4 w-24 h-24 rounded-full pointer-events-none"
        style={{ background: glowColor, opacity: 0.15, filter: "blur(16px)" }}
      />
      {/* Bottom accent */}
      <div
        className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
        style={{ background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`, opacity: 0.4 }}
      />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium mb-1" style={{ ...ku, color: "rgba(148,163,184,0.7)" }}>
            {label}
          </p>
          <div
            className="text-3xl font-black mb-1"
            style={{ color: accentColor, textShadow: `0 0 20px ${glowColor}` }}
          >
            {loading ? (
              <span
                className="inline-block w-16 h-8 rounded-lg animate-pulse"
                style={{ background: "rgba(255,255,255,0.06)" }}
              />
            ) : (
              value ?? "—"
            )}
          </div>
          <p className="text-[11px]" style={{ ...ku, color: "rgba(100,116,139,0.9)" }}>
            {sublabel}
          </p>
          {note && typeof value === "number" && note.when(value) && (
            <p className="text-[10px] mt-0.5 font-medium" style={{ ...ku, color: accentColor, opacity: 0.75 }}>
              {note.text}
            </p>
          )}
        </div>
        <div
          className="rounded-xl p-2.5"
          style={{
            background: `${glowColor}22`,
            border: `1px solid ${accentColor}33`,
          }}
        >
          <Icon className="h-5 w-5" style={{ color: accentColor }} />
        </div>
      </div>
    </div>
  );
}


/* ── Custom Tooltip ── */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-3 py-2 text-sm"
      style={{
        background: "rgba(5,15,35,0.95)",
        border: "1px solid rgba(255,255,255,0.1)",
        backdropFilter: "blur(12px)",
        fontFamily: "'Noto Kufi Arabic', sans-serif",
        color: "white",
      }}
    >
      <p className="font-semibold">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>{p.value}</p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const today = new Date();

  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: deptBreakdown, isLoading: loadingDept } = useGetDepartmentBreakdown({ query: { queryKey: getGetDepartmentBreakdownQueryKey() } });
  const { data: roleBreakdown } = useGetRoleBreakdown({ query: { queryKey: getGetRoleBreakdownQueryKey() } });
  const { data: recentStaff, isLoading: loadingRecent } = useGetRecentStaff({ query: { queryKey: getGetRecentStaffQueryKey() } });

  // ── Live clock ──────────────────────────────────────────────────────────
  const [now, setNow] = React.useState(new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const toKu = (n: number) =>
    String(n).padStart(2, "0").replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

  const h24   = now.getHours();
  const h12   = h24 % 12 || 12;
  const clockH = toKu(h12);
  const clockM = toKu(now.getMinutes());
  const clockS = toKu(now.getSeconds());
  const period = h24 < 12 ? "AM" : h24 < 17 ? "نیوەڕۆ" : "ئێوارە";

  return (
    <div className="space-y-6" data-testid="page-dashboard" style={ku}>

      {/* ══ HERO BANNER ══ */}
      <div
        className="relative overflow-hidden rounded-2xl p-6 slide-up"
        style={{
          background: "linear-gradient(135deg, rgba(10,20,50,0.97) 0%, rgba(15,30,70,0.97) 100%)",
          border: "1px solid rgba(255,255,255,0.07)",
          boxShadow: "0 0 60px rgba(59,130,246,0.08), 0 20px 40px rgba(0,0,0,0.4)",
        }}
      >
        {/* Mesh grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.025]"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.8) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.8) 1px,transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* Radial glow top-left */}
        <div className="absolute top-0 right-0 w-80 h-80 pointer-events-none"
          style={{ background: "radial-gradient(circle at top right, rgba(59,130,246,0.12) 0%, transparent 70%)" }} />
        {/* Radial glow bottom */}
        <div className="absolute bottom-0 left-0 w-60 h-60 pointer-events-none"
          style={{ background: "radial-gradient(circle at bottom left, rgba(139,92,246,0.08) 0%, transparent 70%)" }} />

        <div className="relative flex flex-col lg:flex-row items-center gap-6">
          {/* Left: Text */}
          <div className="flex-1 text-right">

            {/* E-Diwan title — medium gradient */}
            <div className="mb-2">
              <span
                className="font-black tracking-wide"
                style={{
                  fontSize: "clamp(1rem, 2vw, 1.35rem)",
                  background: "linear-gradient(120deg, #38bdf8 0%, #818cf8 45%, #34d399 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  letterSpacing: "0.04em",
                  filter: "drop-shadow(0 0 12px rgba(99,102,241,0.4))",
                }}
              >
                سیستەمی E-Diwan
              </span>
            </div>

            {/* Live clock — English digits */}
            <div className="flex items-end justify-end gap-1.5 mb-2" dir="ltr">
              {/* HH:MM */}
              <div className="flex items-center" style={{ lineHeight: 1 }}>
                <span
                  className="font-black tabular-nums"
                  style={{
                    fontFamily: "ui-monospace, 'Cascadia Code', monospace",
                    fontSize: "clamp(1.8rem, 4vw, 2.4rem)",
                    color: "white",
                    letterSpacing: "-0.02em",
                    textShadow: "0 0 30px rgba(99,102,241,0.5)",
                  }}
                >
                  {String(h12).padStart(2, "0")}
                </span>
                <span
                  className="font-black"
                  style={{
                    fontFamily: "monospace",
                    fontSize: "clamp(1.8rem, 4vw, 2.4rem)",
                    color: "#818cf8",
                    margin: "0 1px",
                    animation: "clock-blink 1s step-end infinite",
                  }}
                >
                  :
                </span>
                <span
                  className="font-black tabular-nums"
                  style={{
                    fontFamily: "ui-monospace, 'Cascadia Code', monospace",
                    fontSize: "clamp(1.8rem, 4vw, 2.4rem)",
                    color: "white",
                    letterSpacing: "-0.02em",
                    textShadow: "0 0 30px rgba(99,102,241,0.5)",
                  }}
                >
                  {String(now.getMinutes()).padStart(2, "0")}
                </span>
              </div>
              {/* Seconds + period stacked */}
              <div className="flex flex-col items-start pb-0.5 gap-0.5" style={{ lineHeight: 1 }}>
                <span
                  className="tabular-nums font-bold"
                  style={{
                    fontFamily: "ui-monospace, monospace",
                    fontSize: "0.8rem",
                    color: "rgba(148,163,184,0.5)",
                  }}
                >
                  {String(now.getSeconds()).padStart(2, "0")}
                </span>
                <span
                  className="font-semibold"
                  style={{ ...ku, fontSize: "0.7rem", color: "#38bdf8" }}
                >
                  {period}
                </span>
              </div>
            </div>

            <p className="text-sm text-white/50 mb-4" style={ku}>
              {format(today, "EEEE, dd MMMM yyyy")}
            </p>

          </div>

          {/* Right: E-Diwan command center */}
          <div className="dashboard-command-center relative shrink-0" data-testid="dashboard-command-center">
            <div className="dashboard-command-grid" />
            <div className="dashboard-command-orbit dashboard-command-orbit-one" />
            <div className="dashboard-command-orbit dashboard-command-orbit-two" />
            <div className="dashboard-command-beam dashboard-command-beam-one" />
            <div className="dashboard-command-beam dashboard-command-beam-two" />

            <div className="dashboard-command-core">
              <div className="dashboard-command-core-halo" />
              <div className="dashboard-command-core-inner">
                <img
                  src={sharazherLogo}
                  alt="لۆگۆی بەڕێوبەرایەتی پەروەردەی شارەزوور"
                  className="dashboard-command-logo"
                />
              </div>
            </div>

            <div className="dashboard-command-node dashboard-command-node-top">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span style={ku}>زیرەکی</span>
            </div>
            <div className="dashboard-command-node dashboard-command-node-left">
              <Layers className="h-3.5 w-3.5 text-cyan-300" />
              <span style={ku}>داتا</span>
            </div>
            <div className="dashboard-command-node dashboard-command-node-right">
              <Zap className="h-3.5 w-3.5 text-emerald-300" />
              <span style={ku}>خێرا</span>
            </div>

          </div>
        </div>
      </div>

      {/* ══ STAT CARDS ══ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="کۆی فەرمانبەران" sublabel="فەرمانبەری خزمەتکار"
          value={summary?.total_staff} loading={loadingSummary}
          icon={Users} accentColor="#60a5fa" glowColor="rgba(59,130,246,0.6)" delay={0}
          note={{ text: "فەرمانبەری خزمەتەکار", when: (v) => v < 95 }}
        />
        <StatCard
          label="هۆبەکان" sublabel="بەشی خزمەت"
          value={summary?.total_departments} loading={loadingSummary}
          icon={Building2} accentColor="#34d399" glowColor="rgba(16,185,129,0.6)" delay={60}
        />
        <StatCard
          label="ئەرکەکان" sublabel="جۆری دەسەڵات"
          value={summary?.total_roles} loading={loadingSummary}
          icon={Shield} accentColor="#a78bfa" glowColor="rgba(139,92,246,0.6)" delay={120}
        />
        <StatCard
          label="کارمەندی نوێ" sublabel="ئەم مانگە"
          value={summary?.new_this_month} loading={loadingSummary}
          icon={TrendingUp} accentColor="#fbbf24" glowColor="rgba(245,158,11,0.6)" delay={180}
        />
      </div>

      {/* ══ DEPARTMENT CHART — full width ══ */}
      <div
        className="rounded-2xl p-5 slide-up"
        style={{
          animationDelay: "200ms",
          background: "rgba(255,255,255,0.035)",
          border: "1px solid rgba(255,255,255,0.07)",
          backdropFilter: "blur(12px)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5" dir="rtl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.2)" }}>
              <Building2 className="h-4 w-4" style={{ color: "#34d399" }} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white" style={ku}>ژمارەی فەرمانبەر بە پێ هۆبە</h3>
              <p className="text-[11px]" style={{ ...ku, color: "rgba(100,116,139,0.6)" }}>ڕیزبەندکراو لە زۆر بۆ کەم</p>
            </div>
          </div>
          {deptBreakdown?.length ? (
            <span className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full"
              style={{ background: "rgba(52,211,153,0.1)", color: "#34d399", border: "1px solid rgba(52,211,153,0.2)" }}>
              {deptBreakdown.length} هۆبە
            </span>
          ) : null}
        </div>

        {loadingDept ? (
          <div className="h-52 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
          </div>
        ) : !deptBreakdown?.length ? (
          <div className="h-52 flex items-center justify-center text-sm" style={{ ...ku, color: "rgba(100,116,139,0.7)" }}>زانیاری نییە</div>
        ) : (() => {
          const sorted = [...deptBreakdown]
            .sort((a: any, b: any) => Number(b.staff_count) - Number(a.staff_count));
          const total = sorted.reduce((s: number, d: any) => s + Number(d.staff_count), 0) || 1;
          const max   = Number(sorted[0]?.staff_count) || 1;
          return (
            <div className="overflow-y-auto pr-1" style={{ maxHeight: 320,
              scrollbarWidth: "thin", scrollbarColor: "rgba(52,211,153,0.3) transparent" }}>
              <div className="space-y-3">
                {sorted.map((d: any, i: number) => {
                  const cnt  = Number(d.staff_count);
                  const pct  = Math.round((cnt / total) * 100);
                  const barW = (cnt / max) * 100;
                  const color = CHART_COLORS[i % CHART_COLORS.length];
                  return (
                    <div key={d.department_name}>
                      <div className="flex items-center justify-between mb-1.5" dir="rtl">
                        {/* Rank + name */}
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-black tabular-nums w-5 text-center shrink-0"
                            style={{ color: "rgba(100,116,139,0.5)" }}>
                            {i + 1}
                          </span>
                          <span className="text-[12px] font-semibold truncate"
                            style={{ ...ku, color: "rgba(203,213,225,0.92)" }}>
                            {d.department_name}
                          </span>
                        </div>
                        {/* Stats */}
                        <div className="flex items-center gap-2 shrink-0 mr-2">
                          <span className="text-[11px] font-bold tabular-nums"
                            style={{ color }}>
                            {cnt}
                          </span>
                          <span className="text-[10px] font-semibold tabular-nums rounded-full px-1.5 py-0.5"
                            style={{ background: `${color}15`, color: `${color}bb`,
                              border: `1px solid ${color}28` }}>
                            {pct}٪
                          </span>
                        </div>
                      </div>
                      {/* Bar */}
                      <div className="h-1.5 rounded-full overflow-hidden mr-7"
                        style={{ background: "rgba(255,255,255,0.05)" }}>
                        <div className="h-full rounded-full"
                          style={{
                            width: `${barW}%`,
                            background: `linear-gradient(90deg, ${color}55, ${color}ee)`,
                            boxShadow: `0 0 8px ${color}50`,
                            transition: "width 0.9s cubic-bezier(0.4,0,0.2,1)",
                          }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>

      {/* ══ RECENT STAFF TABLE ══ */}
      <div
        className="rounded-2xl overflow-hidden slide-up"
        style={{
          animationDelay: "320ms",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          backdropFilter: "blur(12px)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
          dir="rtl"
        >
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.2)" }}
            >
              <Users className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white" style={ku}>نوێترین فەرمانبەران</h3>
              <p className="text-[11px]" style={{ ...ku, color: "rgba(100,116,139,0.8)" }}>دوایین فەرمانبەرانی زیادکراو</p>
            </div>
          </div>
          <Link href="/staff">
            <span className="text-xs font-medium cursor-pointer transition-colors hover:text-white" style={{ ...ku, color: "#60a5fa" }}>
              هەموو ببینە ←
            </span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th style={ku}>#</th>
                <th style={ku}>ناوی چوارى</th>
                <th style={ku}>کۆدی فەرمانبەر</th>
                <th style={ku}>ژمارەى کەسى (UPN)</th>
                <th style={ku}>مۆبایل</th>
                <th style={ku}>پۆست</th>
                <th style={ku}>هۆبە</th>
                <th style={ku}>بڕوانامە</th>
                <th style={ku}>پیشە</th>
                <th style={ku}>جۆرى پیشە</th>
                <th style={ku}>پسپۆڕى</th>
              </tr>
            </thead>
            <tbody>
              {loadingRecent ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 11 }).map((_, j) => (
                      <td key={j}>
                        <div
                          className="h-4 rounded-lg animate-pulse"
                          style={{ background: "rgba(255,255,255,0.05)", width: `${40 + j * 5}%`, marginRight: "auto" }}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              ) : !recentStaff?.length ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: "center", padding: "48px 0" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                      <Users style={{ width: 32, height: 32, opacity: 0.15, color: "white" }} />
                      <span style={{ ...ku, color: "rgba(100,116,139,0.7)", fontSize: 14 }}>
                        هیچ فەرمانبەرێک نەدۆزرایەوە
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                recentStaff.map((staff, idx) => {
                  const s = staff as any;
                  return (
                    <tr key={staff.id} style={{ animationDelay: `${idx * 40}ms` }}>
                      {/* # */}
                      <td style={{ color: "rgba(100,116,139,0.7)", fontSize: 12 }}>{idx + 1}</td>

                      {/* ناوی چوارى */}
                      <td>
                        <div className="font-semibold text-white text-sm" style={ku}>{staff.full_name}</div>
                        <div className="text-[11px]" style={{ color: "rgba(100,116,139,0.8)" }}>{staff.email}</div>
                      </td>

                      {/* کۆدی فەرمانبەر */}
                      <td>
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md" style={{ background: "rgba(255,255,255,0.05)", color: "rgba(148,163,184,0.8)" }}>
                          {staff.username?.toUpperCase()}
                        </span>
                      </td>

                      {/* UPN */}
                      <td>
                        <span className="font-mono text-xs" style={{ color: "rgba(148,163,184,0.8)" }}>
                          {s.upn || <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic" }}>—</span>}
                        </span>
                      </td>

                      {/* مۆبایل */}
                      <td>
                        <span className="font-mono text-xs" style={{ color: "rgba(148,163,184,0.8)" }}>
                          {s.phone || <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic" }}>—</span>}
                        </span>
                      </td>

                      {/* پۆست */}
                      <td>
                        {s.position ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.2)", color: "#60a5fa", fontFamily: "'Noto Kufi Arabic',sans-serif", whiteSpace: "nowrap" }}>
                            {s.position}
                          </span>
                        ) : <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic", fontSize: 11 }}>—</span>}
                      </td>

                      {/* هۆبە */}
                      <td>
                        {staff.department_name ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.2)", color: "#34d399", fontFamily: "'Noto Kufi Arabic',sans-serif", whiteSpace: "nowrap" }}>
                            {staff.department_name}
                          </span>
                        ) : <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic", fontSize: 11 }}>بێ هۆبە</span>}
                      </td>

                      {/* بڕوانامە */}
                      <td>
                        {s.qualification ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)", color: "#fbbf24", fontFamily: "'Noto Kufi Arabic',sans-serif", whiteSpace: "nowrap" }}>
                            {s.qualification}
                          </span>
                        ) : <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic", fontSize: 11 }}>—</span>}
                      </td>

                      {/* پیشە */}
                      <td>
                        <span className="text-xs" style={{ color: "rgba(148,163,184,0.8)", whiteSpace: "nowrap" }}>
                          {s.profession || <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic" }}>—</span>}
                        </span>
                      </td>

                      {/* جۆرى پیشە */}
                      <td>
                        <span className="text-xs" style={{ color: "rgba(148,163,184,0.8)", whiteSpace: "nowrap" }}>
                          {s.profession_type || <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic" }}>—</span>}
                        </span>
                      </td>

                      {/* پسپۆڕى */}
                      <td>
                        {s.specialization ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.2)", color: "#a78bfa", fontFamily: "'Noto Kufi Arabic',sans-serif", whiteSpace: "nowrap" }}>
                            {s.specialization}
                          </span>
                        ) : <span style={{ color: "rgba(100,116,139,0.4)", fontStyle: "italic", fontSize: 11 }}>—</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
