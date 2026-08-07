import React, { useId } from "react";

/* ─────────────────────────────────────────────
   Robot Alpha — Data Operator (Blue / Indigo)
   Left robot in the dashboard scene.
   Right arm raised toward the data beam.
   Chest: keyboard + waveform screen.
───────────────────────────────────────────── */
export function RobotAlpha({ animate = true }: { animate?: boolean }) {
  const uid = useId().replace(/:/g, "");
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animate ? "robot-float" : ""}`}
      style={{ width: 120, height: 168 }}
    >
      {/* Ambient glow */}
      <div
        className="absolute pointer-events-none rounded-full blur-2xl opacity-25"
        style={{ inset: 0, background: "rgba(96,165,250,0.7)", top: "30%", transform: "scale(0.65)" }}
      />
      <svg
        viewBox="0 0 100 150"
        width={120}
        height={168}
        xmlns="http://www.w3.org/2000/svg"
        overflow="visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`ag-body-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="100%" stopColor="#0f2060" />
          </linearGradient>
          <linearGradient id={`ag-head-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id={`ag-arm-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="100%" stopColor="#0f2060" />
          </linearGradient>
          <filter id={`ag-glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`ag-soft-${uid}`}>
            <feGaussianBlur stdDeviation="1.5" />
          </filter>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="50" cy="147" rx="24" ry="4.5" fill="rgba(96,165,250,0.18)" />

        {/* ── ANTENNA ── */}
        <rect x="47" y="4" width="6" height="18" rx="3" fill="#071330" />
        <rect x="43" y="20" width="14" height="3.5" rx="1.75" fill="#0d1f4a" />
        {/* Tip glow */}
        <circle cx="50" cy="4" r="5.5" fill="#071330" />
        <circle cx="50" cy="4" r="3.8" fill="#60a5fa" className="antenna-tip" />
        <circle cx="50" cy="4" r="3.8" fill="#60a5fa" filter={`url(#ag-soft-${uid})`} opacity="0.55" />
        {/* Orbital signal rings */}
        <circle cx="50" cy="4" r="7.5" fill="none" stroke="#60a5fa" strokeWidth="0.5" opacity="0.28" />
        <circle cx="50" cy="4" r="10" fill="none" stroke="#60a5fa" strokeWidth="0.4" opacity="0.14" />

        {/* ── HEAD ── */}
        {/* Main head — angular chamfered corners */}
        <path d="M18 23 L22 19 L78 19 L82 23 L82 63 L78 67 L22 67 L18 63 Z"
          fill={`url(#ag-head-${uid})`} />
        {/* Top highlight bevel */}
        <path d="M22 19 L78 19 L82 23 L78 22 L22 22 L18 23 Z" fill="white" opacity="0.07" />

        {/* Ear sensor pods */}
        <rect x="5" y="28" width="13" height="26" rx="4" fill="#152e72" />
        <rect x="82" y="28" width="13" height="26" rx="4" fill="#152e72" />
        {/* Ear circuit lines */}
        {[33, 39, 45].map((y, i) => (
          <React.Fragment key={i}>
            <line x1="7" y1={y} x2="15" y2={y} stroke="#60a5fa" strokeWidth="0.9" opacity={i === 1 ? 0.3 : 0.5} />
            <circle cx="7" cy={y} r="1" fill="#60a5fa" opacity="0.6" />
            <line x1="85" y1={y} x2="93" y2={y} stroke="#60a5fa" strokeWidth="0.9" opacity={i === 1 ? 0.3 : 0.5} />
            <circle cx="93" cy={y} r="1" fill="#60a5fa" opacity="0.6" />
          </React.Fragment>
        ))}

        {/* Visor / faceplate */}
        <rect x="21" y="23" width="58" height="40" rx="7" fill="#04091c" opacity="0.93" />
        <rect x="22" y="24" width="56" height="38" rx="6" fill="none" stroke="#60a5fa" strokeWidth="0.5" opacity="0.35" />

        {/* ── EYES — hexagonal prism style ── */}
        {/* Left eye */}
        <g filter={`url(#ag-glow-${uid})`}>
          <polygon points="29,39 23,47 29,55 38,55 44,47 38,39" fill="#04091c" opacity="0.6" />
          <polygon points="30,41 25,47 30,53 37,53 42,47 37,41" fill="#60a5fa" opacity="0.9" />
          <polygon points="32,44 28,47 32,50 35,50 38,47 35,44" fill="#eff6ff" opacity="0.8" />
          <circle cx="33.5" cy="47" r="2.8" fill="#04091c" />
          <circle cx="35" cy="45" r="1.1" fill="white" opacity="0.95" />
        </g>
        {/* Right eye */}
        <g filter={`url(#ag-glow-${uid})`}>
          <polygon points="62,39 56,47 62,55 71,55 77,47 71,39" fill="#04091c" opacity="0.6" />
          <polygon points="63,41 58,47 63,53 70,53 75,47 70,41" fill="#60a5fa" opacity="0.9" />
          <polygon points="65,44 61,47 65,50 68,50 71,47 68,44" fill="#eff6ff" opacity="0.8" />
          <circle cx="66.5" cy="47" r="2.8" fill="#04091c" />
          <circle cx="68" cy="45" r="1.1" fill="white" opacity="0.95" />
        </g>

        {/* Scan line */}
        <rect x="21" y="50" width="58" height="1.5" rx="0.75" fill="#60a5fa" opacity="0.18" className="scan-line" />

        {/* Lower faceplate — TX status */}
        <rect x="25" y="58" width="50" height="7" rx="3" fill="#04091c" opacity="0.6" />
        <text x="50" y="63.5" textAnchor="middle" fontSize="3.8" fill="#60a5fa" opacity="0.7"
          fontFamily="'Courier New', monospace" letterSpacing="0.5">TX ● STREAM ACTIVE</text>

        {/* ── NECK ── */}
        <rect x="40" y="67" width="20" height="11" rx="4.5" fill="#071330" />
        {/* Neck vents */}
        {[44, 48, 52, 56].map((x) => (
          <React.Fragment key={x}>
            <line x1={x} y1="70" x2={x} y2="75" stroke="#60a5fa" strokeWidth="1" opacity="0.35" />
          </React.Fragment>
        ))}

        {/* ── BODY ── */}
        <path d="M13 78 L17 74 L83 74 L87 78 L87 126 L83 130 L17 130 L13 126 Z"
          fill={`url(#ag-body-${uid})`} />
        {/* Body top bevel highlight */}
        <path d="M17 74 L83 74 L87 78 L83 77 L17 77 L13 78 Z" fill="white" opacity="0.05" />
        {/* Side vents */}
        {[84, 91, 98].map((y) => (
          <React.Fragment key={y}>
            <rect x="13" y={y} width="4" height="2.5" rx="1" fill="#60a5fa" opacity="0.35" />
            <rect x="83" y={y} width="4" height="2.5" rx="1" fill="#60a5fa" opacity="0.35" />
          </React.Fragment>
        ))}

        {/* ── CHEST PANEL ── */}
        <rect x="18" y="80" width="64" height="42" rx="8" fill="#040c20" opacity="0.88" />
        <rect x="19" y="81" width="62" height="40" rx="7" fill="none" stroke="#60a5fa" strokeWidth="0.55" opacity="0.3" />

        {/* Waveform screen (upper chest) */}
        <rect x="22" y="83" width="56" height="18" rx="4.5" fill="#060f26" />
        <rect x="23" y="84" width="54" height="16" rx="3.5" fill="none" stroke="#60a5fa" strokeWidth="0.4" opacity="0.5" />
        {/* Waveform data */}
        <polyline
          points="25,95 28,90 31,96 34,88 37,93 40,86 43,92 46,85 49,91 52,84 55,90 58,83 61,89 64,85 67,91 70,87 74,93"
          fill="none" stroke="#60a5fa" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.85"
        />
        <polyline
          points="25,97 28,92 31,98 34,90 37,95 40,89 43,94 46,88 49,93 52,87 55,92 58,86 61,91 64,88 67,93 70,90 74,95"
          fill="none" stroke="#93c5fd" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.28"
        />
        {/* Screen labels */}
        <text x="26" y="88" fontSize="2.8" fill="#38bdf8" opacity="0.55" fontFamily="monospace">OUTBOUND</text>
        <text x="70" y="88" fontSize="2.8" fill="#34d399" opacity="0.55" fontFamily="monospace" textAnchor="end">LIVE</text>

        {/* Keyboard (lower chest) */}
        <rect x="22" y="103" width="56" height="16" rx="4.5" fill="#050a18" />
        {/* Key grid — row 1 */}
        {[24, 30, 36, 42, 48, 54, 60, 66].map((x) => (
          <rect key={x} x={x} y="105" width="5" height="3.5" rx="1" fill="#1e3a8a" opacity="0.75" />
        ))}
        {/* Key grid — row 2 */}
        {[25, 31, 37, 43, 49, 55, 61].map((x) => (
          <rect key={x} x={x} y="111" width="5" height="3.5" rx="1" fill="#1e3a8a" opacity="0.65" />
        ))}
        {/* Spacebar */}
        <rect x="32" y="117" width="36" height="3.5" rx="1.5" fill="#1e3a8a" opacity="0.65" />

        {/* Body bottom panel seam */}
        <line x1="17" y1="128" x2="83" y2="128" stroke="#60a5fa" strokeWidth="0.5" opacity="0.18" />

        {/* ── LEFT ARM — hanging at side ── */}
        {/* Shoulder cap */}
        <path d="M13 78 L17 74 L17 80 L13 84 Z" fill="#162e6a" />
        <circle cx="13" cy="82" r="6.5" fill="#162e6a" />
        {/* Upper arm */}
        <rect x="0" y="78" width="13" height="11" rx="5.5" fill="#122661" />
        <rect x="0" y="89" width="13" height="28" rx="6.5" fill="#122661" />
        {/* Elbow ring */}
        <rect x="0" y="110" width="13" height="4" rx="2" fill="#1e3a8a" />
        {/* Lower arm */}
        <rect x="1" y="114" width="11" height="14" rx="5" fill="#0f1e50" />
        {/* Hand */}
        <ellipse cx="6.5" cy="128" rx="6" ry="5.5" fill="#071330" />
        <ellipse cx="6.5" cy="128" rx="3.5" ry="3" fill="#122661" opacity="0.5" />

        {/* ── RIGHT ARM — raised toward beam ── */}
        {/* Shoulder cap */}
        <path d="M87 78 L83 74 L83 80 L87 84 Z" fill="#162e6a" />
        <circle cx="87" cy="82" r="6.5" fill="#162e6a" />
        {/* Upper arm — angled upward-right */}
        <path d="M87 76 L87 86 L100 70 L100 60 Z" fill="#122661" />
        {/* Elbow joint */}
        <circle cx="100" cy="63" r="7" fill="#162e6a" />
        {/* Forearm — continuing the angle */}
        <path d="M97 58 L103 68 L116 54 L110 44 Z" fill="#0f1e50" />
        {/* Wrist ring */}
        <ellipse cx="113" cy="47" rx="6" ry="5" transform="rotate(-35 113 47)" fill="#1e3a8a" />
        {/* Hand / emitter */}
        <ellipse cx="116" cy="43" rx="6.5" ry="6" transform="rotate(-35 116 43)" fill="#071330" />
        {/* Emitter glow core */}
        <circle cx="116" cy="43" r="3.5" fill="#60a5fa" opacity="0.9" filter={`url(#ag-glow-${uid})`} className="antenna-tip" />
        <circle cx="116" cy="43" r="5.5" fill="#60a5fa" opacity="0.12" />
        {/* Data sparks shooting from hand */}
        <circle cx="120" cy="38" r="1.8" fill="#93c5fd" opacity="0.75" />
        <circle cx="124" cy="33" r="1.2" fill="#60a5fa" opacity="0.45" />
        <circle cx="127" cy="29" r="0.8" fill="#60a5fa" opacity="0.25" />
        <line x1="117" y1="40" x2="123" y2="34" stroke="#60a5fa" strokeWidth="0.7" opacity="0.4" strokeDasharray="1.5 1.5" />

        {/* ── LEGS ── */}
        {/* Hip blocks */}
        <rect x="25" y="129" width="18" height="5" rx="2.5" fill="#071330" />
        <rect x="57" y="129" width="18" height="5" rx="2.5" fill="#071330" />
        {/* Thighs */}
        <rect x="26" y="133" width="16" height="13" rx="5" fill="#0e1e50" />
        <rect x="58" y="133" width="16" height="13" rx="5" fill="#0e1e50" />
        {/* Knee rings */}
        <rect x="25" y="143" width="18" height="4" rx="2" fill="#162e6a" />
        <rect x="57" y="143" width="18" height="4" rx="2" fill="#162e6a" />
        {/* Shins */}
        <rect x="26" y="146" width="16" height="8" rx="4" fill="#0b1840" />
        <rect x="58" y="146" width="16" height="8" rx="4" fill="#0b1840" />
        {/* Feet */}
        <path d="M23 152 L45 152 L47 158 L21 158 Z" fill="#122661" />
        <path d="M55 152 L77 152 L79 158 L53 158 Z" fill="#122661" />
        <line x1="26" y1="156" x2="43" y2="156" stroke="#60a5fa" strokeWidth="0.6" opacity="0.3" />
        <line x1="58" y1="156" x2="75" y2="156" stroke="#60a5fa" strokeWidth="0.6" opacity="0.3" />
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Robot Beta — Data Analyst (Teal / Emerald)
   Right robot in the dashboard scene.
   Left arm raised toward the data beam.
   Chest: holographic data display.
───────────────────────────────────────────── */
export function RobotBeta({ animate = true }: { animate?: boolean }) {
  const uid = useId().replace(/:/g, "");
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animate ? "robot-float-slow" : ""}`}
      style={{ width: 120, height: 168 }}
    >
      {/* Ambient glow */}
      <div
        className="absolute pointer-events-none rounded-full blur-2xl opacity-25"
        style={{ inset: 0, background: "rgba(52,211,153,0.7)", top: "30%", transform: "scale(0.65)" }}
      />
      <svg
        viewBox="0 0 100 150"
        width={120}
        height={168}
        xmlns="http://www.w3.org/2000/svg"
        overflow="visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`bg-body-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="100%" stopColor="#022c22" />
          </linearGradient>
          <linearGradient id={`bg-head-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={`bg-arm-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="100%" stopColor="#022c22" />
          </linearGradient>
          <filter id={`bg-glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`bg-soft-${uid}`}>
            <feGaussianBlur stdDeviation="1.5" />
          </filter>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="50" cy="147" rx="24" ry="4.5" fill="rgba(52,211,153,0.18)" />

        {/* ── ANTENNA — dual fork style ── */}
        <rect x="47" y="4" width="6" height="18" rx="3" fill="#011c14" />
        {/* Fork left */}
        <rect x="39" y="4" width="4" height="12" rx="2" fill="#011c14" transform="rotate(-15 41 10)" />
        {/* Fork right */}
        <rect x="57" y="4" width="4" height="12" rx="2" fill="#011c14" transform="rotate(15 59 10)" />
        <rect x="43" y="20" width="14" height="3.5" rx="1.75" fill="#023828" />
        {/* Main tip */}
        <circle cx="50" cy="4" r="5.5" fill="#011c14" />
        <circle cx="50" cy="4" r="3.8" fill="#34d399" className="antenna-tip" />
        <circle cx="50" cy="4" r="3.8" fill="#34d399" filter={`url(#bg-soft-${uid})`} opacity="0.55" />
        {/* Side tips */}
        <circle cx="39" cy="5" r="2.5" fill="#34d399" opacity="0.6" className="antenna-tip" />
        <circle cx="61" cy="5" r="2.5" fill="#34d399" opacity="0.6" className="antenna-tip" />
        {/* Signal rings */}
        <circle cx="50" cy="4" r="7.5" fill="none" stroke="#34d399" strokeWidth="0.5" opacity="0.28" />
        <circle cx="50" cy="4" r="10" fill="none" stroke="#34d399" strokeWidth="0.4" opacity="0.14" />

        {/* ── HEAD — wider, more analytical look ── */}
        {/* Main head with rounded-hex corners */}
        <path d="M15 22 L20 18 L80 18 L85 22 L85 64 L80 68 L20 68 L15 64 Z"
          fill={`url(#bg-head-${uid})`} />
        <path d="M20 18 L80 18 L85 22 L80 21 L20 21 L15 22 Z" fill="white" opacity="0.07" />

        {/* Ear sensor pods — bulkier */}
        <rect x="3" y="26" width="12" height="30" rx="4" fill="#044a36" />
        <rect x="85" y="26" width="12" height="30" rx="4" fill="#044a36" />
        {/* Ear dots (status indicators) */}
        {[30, 37, 44, 51].map((y, i) => (
          <React.Fragment key={i}>
            <circle cx="9" cy={y} r="1.8" fill="#34d399" opacity={i % 2 === 0 ? 0.7 : 0.3} />
            <circle cx="91" cy={y} r="1.8" fill="#34d399" opacity={i % 2 === 0 ? 0.7 : 0.3} />
          </React.Fragment>
        ))}
        {/* Ear vertical bars */}
        <line x1="5" y1="27" x2="5" y2="55" stroke="#34d399" strokeWidth="1.2" opacity="0.2" />
        <line x1="13" y1="27" x2="13" y2="55" stroke="#34d399" strokeWidth="1.2" opacity="0.2" />
        <line x1="87" y1="27" x2="87" y2="55" stroke="#34d399" strokeWidth="1.2" opacity="0.2" />
        <line x1="95" y1="27" x2="95" y2="55" stroke="#34d399" strokeWidth="1.2" opacity="0.2" />

        {/* Visor */}
        <rect x="19" y="22" width="62" height="42" rx="8" fill="#020f08" opacity="0.94" />
        <rect x="20" y="23" width="60" height="40" rx="7" fill="none" stroke="#34d399" strokeWidth="0.5" opacity="0.35" />

        {/* ── EYES — circular multi-ring iris style ── */}
        {/* Left eye */}
        <g filter={`url(#bg-glow-${uid})`}>
          <circle cx="33" cy="46" r="10" fill="#020f08" opacity="0.7" />
          <circle cx="33" cy="46" r="8.5" fill="#011c14" />
          <circle cx="33" cy="46" r="7" stroke="#34d399" strokeWidth="0.8" fill="none" opacity="0.5" />
          <circle cx="33" cy="46" r="5.5" fill="#34d399" opacity="0.15" />
          <circle cx="33" cy="46" r="4" fill="#34d399" opacity="0.35" />
          <circle cx="33" cy="46" r="2.5" fill="#a7f3d0" opacity="0.9" />
          <circle cx="35" cy="44" r="1.2" fill="white" opacity="0.9" />
        </g>
        {/* Right eye */}
        <g filter={`url(#bg-glow-${uid})`}>
          <circle cx="67" cy="46" r="10" fill="#020f08" opacity="0.7" />
          <circle cx="67" cy="46" r="8.5" fill="#011c14" />
          <circle cx="67" cy="46" r="7" stroke="#34d399" strokeWidth="0.8" fill="none" opacity="0.5" />
          <circle cx="67" cy="46" r="5.5" fill="#34d399" opacity="0.15" />
          <circle cx="67" cy="46" r="4" fill="#34d399" opacity="0.35" />
          <circle cx="67" cy="46" r="2.5" fill="#a7f3d0" opacity="0.9" />
          <circle cx="69" cy="44" r="1.2" fill="white" opacity="0.9" />
        </g>

        {/* Scan line */}
        <rect x="19" y="52" width="62" height="1.5" rx="0.75" fill="#34d399" opacity="0.18" className="scan-line" />

        {/* Lower faceplate — RX status */}
        <rect x="23" y="59" width="54" height="7" rx="3" fill="#020f08" opacity="0.6" />
        <text x="50" y="64.5" textAnchor="middle" fontSize="3.8" fill="#34d399" opacity="0.7"
          fontFamily="'Courier New', monospace" letterSpacing="0.5">RX ● DATA RECEIVED</text>

        {/* ── NECK ── */}
        <rect x="39" y="68" width="22" height="11" rx="5" fill="#011c14" />
        {/* Neck vents */}
        {[43, 47, 51, 55, 59].map((x) => (
          <line key={x} x1={x} y1="71" x2={x} y2="76" stroke="#34d399" strokeWidth="1" opacity="0.3" />
        ))}

        {/* ── BODY ── */}
        <path d="M12 78 L16 74 L84 74 L88 78 L88 126 L84 130 L16 130 L12 126 Z"
          fill={`url(#bg-body-${uid})`} />
        <path d="M16 74 L84 74 L88 78 L84 77 L16 77 L12 78 Z" fill="white" opacity="0.05" />
        {/* Side vents */}
        {[84, 91, 98, 105].map((y) => (
          <React.Fragment key={y}>
            <rect x="12" y={y} width="4" height="2.5" rx="1" fill="#34d399" opacity="0.3" />
            <rect x="84" y={y} width="4" height="2.5" rx="1" fill="#34d399" opacity="0.3" />
          </React.Fragment>
        ))}

        {/* ── CHEST PANEL — Holographic data display ── */}
        <rect x="17" y="80" width="66" height="42" rx="8" fill="#020e09" opacity="0.88" />
        <rect x="18" y="81" width="64" height="40" rx="7" fill="none" stroke="#34d399" strokeWidth="0.55" opacity="0.3" />

        {/* Holographic ring display */}
        <circle cx="50" cy="97" r="16" fill="#020e09" stroke="#34d399" strokeWidth="0.5" opacity="0.4" />
        <circle cx="50" cy="97" r="13" fill="none" stroke="#34d399" strokeWidth="0.7" opacity="0.3" />
        <circle cx="50" cy="97" r="10" fill="none" stroke="#6ee7b7" strokeWidth="0.5" opacity="0.4" />
        <circle cx="50" cy="97" r="7" fill="#034a30" opacity="0.5" />
        {/* Data bars inside ring */}
        <rect x="44" y="90" width="3" height="14" rx="1" fill="#34d399" opacity="0.3" />
        <rect x="48.5" y="87" width="3" height="20" rx="1" fill="#34d399" opacity="0.7" />
        <rect x="53" y="91" width="3" height="12" rx="1" fill="#34d399" opacity="0.5" />
        {/* Center core */}
        <circle cx="50" cy="97" r="3.5" fill="#34d399" opacity="0.85" filter={`url(#bg-glow-${uid})`} />

        {/* Bottom data rows */}
        <rect x="21" y="116" width="58" height="4" rx="2" fill="#011c14" />
        {/* Progress bar */}
        <rect x="22" y="117" width="38" height="2" rx="1" fill="#34d399" opacity="0.65" />
        <rect x="21" y="122" width="58" height="4" rx="2" fill="#011c14" />
        <rect x="22" y="123" width="52" height="2" rx="1" fill="#6ee7b7" opacity="0.4" />

        {/* Top corner labels */}
        <text x="21" y="88" fontSize="3" fill="#34d399" opacity="0.5" fontFamily="monospace">INPUT</text>
        <text x="79" y="88" fontSize="3" fill="#a7f3d0" opacity="0.5" fontFamily="monospace" textAnchor="end">PROC</text>

        {/* Body bottom seam */}
        <line x1="16" y1="128" x2="84" y2="128" stroke="#34d399" strokeWidth="0.5" opacity="0.18" />

        {/* ── LEFT ARM — raised toward beam ── */}
        {/* Shoulder cap */}
        <path d="M12 78 L16 74 L16 80 L12 84 Z" fill="#044a36" />
        <circle cx="12" cy="82" r="6.5" fill="#044a36" />
        {/* Upper arm — angled upward-left (toward beam) */}
        <path d="M12 76 L12 86 L-1 70 L-1 60 Z" fill="#033d2d" />
        {/* Elbow joint */}
        <circle cx="-1" cy="63" r="7" fill="#044a36" />
        {/* Forearm */}
        <path d="M2 58 L-4 68 L-17 54 L-11 44 Z" fill="#022c22" />
        {/* Wrist ring */}
        <ellipse cx="-14" cy="47" rx="6" ry="5" transform="rotate(35 -14 47)" fill="#065f46" />
        {/* Hand / receiver */}
        <ellipse cx="-17" cy="43" rx="6.5" ry="6" transform="rotate(35 -17 43)" fill="#011c14" />
        {/* Receiver bowl glow */}
        <circle cx="-17" cy="43" r="3.5" fill="#34d399" opacity="0.85" filter={`url(#bg-glow-${uid})`} className="antenna-tip" />
        <circle cx="-17" cy="43" r="5.5" fill="#34d399" opacity="0.12" />
        {/* Data capture sparks */}
        <circle cx="-21" cy="38" r="1.8" fill="#6ee7b7" opacity="0.75" />
        <circle cx="-25" cy="33" r="1.2" fill="#34d399" opacity="0.45" />
        <circle cx="-28" cy="29" r="0.8" fill="#34d399" opacity="0.25" />
        <line x1="-18" y1="40" x2="-24" y2="34" stroke="#34d399" strokeWidth="0.7" opacity="0.4" strokeDasharray="1.5 1.5" />

        {/* ── RIGHT ARM — hanging at side ── */}
        <path d="M88 78 L84 74 L84 80 L88 84 Z" fill="#044a36" />
        <circle cx="88" cy="82" r="6.5" fill="#044a36" />
        <rect x="87" y="78" width="13" height="11" rx="5.5" fill="#033d2d" />
        <rect x="87" y="89" width="13" height="28" rx="6.5" fill="#033d2d" />
        <rect x="87" y="110" width="13" height="4" rx="2" fill="#065f46" />
        <rect x="88" y="114" width="11" height="14" rx="5" fill="#022c22" />
        <ellipse cx="93.5" cy="128" rx="6" ry="5.5" fill="#011c14" />
        <ellipse cx="93.5" cy="128" rx="3.5" ry="3" fill="#033d2d" opacity="0.5" />

        {/* ── LEGS ── */}
        <rect x="25" y="129" width="18" height="5" rx="2.5" fill="#011c14" />
        <rect x="57" y="129" width="18" height="5" rx="2.5" fill="#011c14" />
        <rect x="26" y="133" width="16" height="13" rx="5" fill="#022c22" />
        <rect x="58" y="133" width="16" height="13" rx="5" fill="#022c22" />
        {/* Knee rings */}
        <rect x="25" y="143" width="18" height="4" rx="2" fill="#044a36" />
        <rect x="57" y="143" width="18" height="4" rx="2" fill="#044a36" />
        {/* Shins */}
        <rect x="26" y="146" width="16" height="8" rx="4" fill="#021a12" />
        <rect x="58" y="146" width="16" height="8" rx="4" fill="#021a12" />
        {/* Feet */}
        <path d="M23 152 L45 152 L47 158 L21 158 Z" fill="#033d2d" />
        <path d="M55 152 L77 152 L79 158 L53 158 Z" fill="#033d2d" />
        <line x1="26" y1="156" x2="43" y2="156" stroke="#34d399" strokeWidth="0.6" opacity="0.3" />
        <line x1="58" y1="156" x2="75" y2="156" stroke="#34d399" strokeWidth="0.6" opacity="0.3" />
      </svg>
    </div>
  );
}
