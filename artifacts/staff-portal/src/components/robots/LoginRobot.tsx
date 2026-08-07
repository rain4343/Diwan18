import { useId } from "react";

/**
 * Professor DIWAN — Educational Login Robot
 * Mortarboard cap · Owl-ring eyes · Open book in hand
 * Teaching gesture with golden star · Academic gold + deep-navy palette
 */
export function LoginRobot({ animate = true }: { animate?: boolean }) {
  const uid = useId().replace(/:/g, "");

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animate ? "robot-float" : ""}`}
      style={{ width: 120, height: 168 }}
    >
      {/* warm academic glow aura */}
      <div
        className="absolute pointer-events-none blur-2xl rounded-full opacity-30"
        style={{ inset: 0, background: "radial-gradient(circle, rgba(245,197,24,0.55) 0%, rgba(77,217,192,0.3) 60%, transparent 100%)", top: "15%", transform: "scale(0.75)" }}
      />

      <svg
        viewBox="0 0 100 152"
        width={120}
        height={168}
        xmlns="http://www.w3.org/2000/svg"
        overflow="visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`lr-body-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e3254" />
            <stop offset="100%" stopColor="#061728" />
          </linearGradient>
          <linearGradient id={`lr-head-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#124070" />
            <stop offset="100%" stopColor="#0a2a50" />
          </linearGradient>
          <linearGradient id={`lr-book-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f0e8cc" />
            <stop offset="50%" stopColor="#fdf8ee" />
            <stop offset="100%" stopColor="#f0e8cc" />
          </linearGradient>
          <linearGradient id={`lr-cap-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a3a70" />
            <stop offset="100%" stopColor="#0d2450" />
          </linearGradient>
          <filter id={`lr-gold-glow-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`lr-eye-glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`lr-soft-${uid}`}>
            <feGaussianBlur stdDeviation="1.8" />
          </filter>
          <filter id={`lr-star-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* ── ground shadow ── */}
        <ellipse cx="50" cy="149" rx="26" ry="4.5" fill="rgba(77,217,192,0.16)" />

        {/* ════════════════════════════════════
            GRADUATION MORTARBOARD
        ════════════════════════════════════ */}
        {/* Cap dome on head */}
        <path d="M32 22 Q50 13 68 22 L66 26 Q50 18 34 26 Z" fill="#0d2248" />

        {/* Flat board — slight perspective */}
        <path d="M18 14 L50 7 L82 14 L82 19 L50 12 L18 19 Z" fill={`url(#lr-cap-${uid})`} />
        {/* Board top highlight */}
        <path d="M18 14 L50 7 L82 14 L78 15 L50 8.5 L22 15 Z" fill="white" opacity="0.09" />
        {/* Board edge shadow */}
        <path d="M18 19 L50 12 L82 19 L82 20.5 L50 13.5 L18 20.5 Z" fill="#050e1e" opacity="0.5" />
        {/* Board gold trim */}
        <path d="M20 14.5 L50 7.5 L80 14.5" fill="none" stroke="#f5c518" strokeWidth="0.6" opacity="0.5" />

        {/* Tassel cord from right corner */}
        <path d="M82 16 Q88 20 88 30 Q88 38 85 44" fill="none" stroke="#f5c518" strokeWidth="1.4" strokeLinecap="round" />
        {/* Tassel button at top */}
        <circle cx="82" cy="16" r="2.2" fill="#f5c518" filter={`url(#lr-soft-${uid})`} />
        <circle cx="82" cy="16" r="1.5" fill="#fde68a" />
        {/* Tassel fringe */}
        <line x1="83" y1="44" x2="80" y2="54" stroke="#f5c518" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
        <line x1="85" y1="44" x2="85" y2="55" stroke="#f5c518" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
        <line x1="87" y1="44" x2="89" y2="53" stroke="#f5c518" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
        {/* Tassel wrap band */}
        <rect x="81" y="43" width="9" height="3" rx="1.5" fill="#d4a017" opacity="0.85" />

        {/* Floating sparkles around cap */}
        {/* Star 1 — top-left */}
        <g filter={`url(#lr-gold-glow-${uid})`}>
          <path d="M14 10 L15.1 13.3 L18.5 13.3 L15.8 15.3 L16.8 18.6 L14 16.7 L11.2 18.6 L12.2 15.3 L9.5 13.3 L12.9 13.3 Z"
            fill="#f5c518" opacity="0.55" transform="scale(0.65) translate(8 -2)" />
        </g>
        {/* Star 2 — far right */}
        <g filter={`url(#lr-gold-glow-${uid})`}>
          <path d="M92 8 L92.8 10.5 L95.4 10.5 L93.3 12 L94.1 14.5 L92 13 L89.9 14.5 L90.7 12 L88.6 10.5 L91.2 10.5 Z"
            fill="#f5c518" opacity="0.45" />
        </g>
        {/* Dot sparkles */}
        <circle cx="12" cy="18" r="1.2" fill="#fde68a" opacity="0.5" className="antenna-tip" />
        <circle cx="8" cy="9" r="0.9" fill="#f5c518" opacity="0.35" />
        <circle cx="96" cy="22" r="1" fill="#fde68a" opacity="0.4" className="antenna-tip" />

        {/* ════════════════════════════════════
            HEAD
        ════════════════════════════════════ */}
        <path d="M17 22 L21 18 L79 18 L83 22 L83 66 L79 70 L21 70 L17 66 Z"
          fill={`url(#lr-head-${uid})`} />
        {/* Head top bevel */}
        <path d="M21 18 L79 18 L83 22 L79 21 L21 21 L17 22 Z" fill="white" opacity="0.07" />

        {/* Ear sensor pods — book-page style (flat rectangular) */}
        <rect x="4" y="27" width="13" height="27" rx="3" fill="#0b2848" />
        <rect x="83" y="27" width="13" height="27" rx="3" fill="#0b2848" />
        {/* Ear page lines (like book edges) */}
        {[31, 36, 41, 46].map((y) => (
          <line key={y} x1="6" y1={y} x2="14" y2={y} stroke="#4dd9c0" strokeWidth="0.7" opacity="0.35" />
        ))}
        {[31, 36, 41, 46].map((y) => (
          <line key={y} x1="85" y1={y} x2="93" y2={y} stroke="#4dd9c0" strokeWidth="0.7" opacity="0.35" />
        ))}
        {/* Ear gold dot */}
        <circle cx="9" cy="29" r="1.5" fill="#f5c518" opacity="0.5" />
        <circle cx="91" cy="29" r="1.5" fill="#f5c518" opacity="0.5" />

        {/* Visor / faceplate */}
        <rect x="20" y="22" width="60" height="44" rx="8" fill="#030c1a" opacity="0.94" />
        <rect x="21" y="23" width="58" height="42" rx="7" fill="none" stroke="#4dd9c0" strokeWidth="0.45" opacity="0.3" />
        {/* Gold corner accents */}
        <path d="M21 27 L21 23 L25 23" fill="none" stroke="#f5c518" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
        <path d="M75 23 L79 23 L79 27" fill="none" stroke="#f5c518" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
        <path d="M21 61 L21 65 L25 65" fill="none" stroke="#f5c518" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
        <path d="M75 65 L79 65 L79 61" fill="none" stroke="#f5c518" strokeWidth="1" opacity="0.45" strokeLinecap="round" />

        {/* ── OWL-RING EYES ── */}
        {/* Left eye */}
        <g filter={`url(#lr-eye-glow-${uid})`}>
          {/* Outer brow ring */}
          <ellipse cx="34" cy="46" rx="10.5" ry="11" fill="#030c1a" />
          <ellipse cx="34" cy="46" rx="9.5" ry="10" stroke="#f5c518" strokeWidth="0.8" fill="none" opacity="0.6" />
          {/* Mid frame */}
          <ellipse cx="34" cy="46" rx="8" ry="8.5" fill="#05141f" />
          <ellipse cx="34" cy="46" rx="7" ry="7.5" stroke="#4dd9c0" strokeWidth="0.6" fill="none" opacity="0.5" />
          {/* Iris */}
          <ellipse cx="34" cy="46" rx="5.5" ry="6" fill="#4dd9c0" opacity="0.25" />
          <ellipse cx="34" cy="46" rx="4" ry="4.5" fill="#4dd9c0" opacity="0.65" />
          {/* Pupil */}
          <circle cx="34" cy="46" r="2.5" fill="#020a14" />
          {/* Catchlight */}
          <circle cx="35.8" cy="44.2" r="1.2" fill="white" opacity="0.9" />
          <circle cx="33" cy="48" r="0.6" fill="white" opacity="0.35" />
        </g>
        {/* Right eye */}
        <g filter={`url(#lr-eye-glow-${uid})`}>
          <ellipse cx="66" cy="46" rx="10.5" ry="11" fill="#030c1a" />
          <ellipse cx="66" cy="46" rx="9.5" ry="10" stroke="#f5c518" strokeWidth="0.8" fill="none" opacity="0.6" />
          <ellipse cx="66" cy="46" rx="8" ry="8.5" fill="#05141f" />
          <ellipse cx="66" cy="46" rx="7" ry="7.5" stroke="#4dd9c0" strokeWidth="0.6" fill="none" opacity="0.5" />
          <ellipse cx="66" cy="46" rx="5.5" ry="6" fill="#4dd9c0" opacity="0.25" />
          <ellipse cx="66" cy="46" rx="4" ry="4.5" fill="#4dd9c0" opacity="0.65" />
          <circle cx="66" cy="46" r="2.5" fill="#020a14" />
          <circle cx="67.8" cy="44.2" r="1.2" fill="white" opacity="0.9" />
          <circle cx="65" cy="48" r="0.6" fill="white" opacity="0.35" />
        </g>

        {/* Scan line across visor */}
        <rect x="20" y="55" width="60" height="1.5" rx="0.75" fill="#4dd9c0" opacity="0.16" className="scan-line" />

        {/* Gentle smile */}
        <path d="M38 63 Q50 70 62 63" stroke="#f5c518" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
        {/* Smile dimple dots */}
        <circle cx="38" cy="63" r="1.2" fill="#f5c518" opacity="0.5" />
        <circle cx="62" cy="63" r="1.2" fill="#f5c518" opacity="0.5" />

        {/* ── NECK ── */}
        <rect x="40" y="70" width="20" height="10" rx="4.5" fill="#061120" />
        {[44, 48, 52, 56].map((x) => (
          <line key={x} x1={x} y1="73" x2={x} y2="77" stroke="#4dd9c0" strokeWidth="0.9" opacity="0.3" />
        ))}

        {/* ════════════════════════════════════
            BODY
        ════════════════════════════════════ */}
        <path d="M13 80 L17 76 L83 76 L87 80 L87 128 L83 132 L17 132 L13 128 Z"
          fill={`url(#lr-body-${uid})`} />
        {/* Top bevel */}
        <path d="M17 76 L83 76 L87 80 L83 79 L17 79 L13 80 Z" fill="white" opacity="0.05" />
        {/* Side vents */}
        {[86, 93, 100, 107].map((y) => (
          <>
            <rect key={`l${y}`} x="13" y={y} width="4" height="2.5" rx="1" fill="#4dd9c0" opacity="0.28" />
            <rect key={`r${y}`} x="83" y={y} width="4" height="2.5" rx="1" fill="#4dd9c0" opacity="0.28" />
          </>
        ))}

        {/* ── CHEST PANEL — Academic Display ── */}
        <rect x="18" y="82" width="64" height="42" rx="8" fill="#030c1a" opacity="0.9" />
        <rect x="19" y="83" width="62" height="40" rx="7" fill="none" stroke="#4dd9c0" strokeWidth="0.5" opacity="0.28" />
        {/* Gold corner marks */}
        <path d="M19 87 L19 83 L23 83" fill="none" stroke="#f5c518" strokeWidth="0.9" opacity="0.4" strokeLinecap="round" />
        <path d="M77 83 L81 83 L81 87" fill="none" stroke="#f5c518" strokeWidth="0.9" opacity="0.4" strokeLinecap="round" />

        {/* Diploma / certificate icon */}
        <rect x="28" y="86" width="44" height="30" rx="4" fill="#071525" />
        <rect x="29" y="87" width="42" height="28" rx="3" fill="none" stroke="#f5c518" strokeWidth="0.5" opacity="0.4" />
        {/* Seal circle */}
        <circle cx="36" cy="108" r="6" fill="#0a2040" stroke="#f5c518" strokeWidth="0.8" opacity="0.9" />
        <circle cx="36" cy="108" r="4" fill="#f5c518" opacity="0.15" />
        <circle cx="36" cy="108" r="2.5" fill="#f5c518" opacity="0.5" />
        {/* Certificate text lines */}
        <text x="50" y="95" textAnchor="middle" fontSize="5.5" fill="#fde68a" opacity="0.85"
          fontFamily="'Georgia', serif" fontStyle="italic">E = mc²</text>
        <line x1="31" y1="100" x2="69" y2="100" stroke="#4dd9c0" strokeWidth="0.6" opacity="0.35" />
        <line x1="44" y1="104" x2="69" y2="104" stroke="#f5c518" strokeWidth="0.7" opacity="0.4" />
        <line x1="44" y1="108" x2="69" y2="108" stroke="#f5c518" strokeWidth="0.7" opacity="0.3" />
        <line x1="44" y1="112" x2="65" y2="112" stroke="#f5c518" strokeWidth="0.7" opacity="0.2" />

        {/* Body bottom seam */}
        <line x1="17" y1="130" x2="83" y2="130" stroke="#4dd9c0" strokeWidth="0.5" opacity="0.15" />

        {/* ════════════════════════════════════
            LEFT ARM — holding open book
        ════════════════════════════════════ */}
        {/* Shoulder */}
        <circle cx="13" cy="85" r="7" fill="#0d2a4a" />
        {/* Upper arm */}
        <rect x="0" y="81" width="13" height="11" rx="5.5" fill="#0a2240" />
        {/* Lower arm — angled slightly outward */}
        <rect x="0" y="92" width="12" height="28" rx="6" fill="#0a2240" />
        {/* Elbow ring */}
        <rect x="0" y="113" width="12" height="4" rx="2" fill="#0d2a4a" />
        {/* Wrist + hand */}
        <rect x="1" y="117" width="10" height="10" rx="4" fill="#071a30" />
        <ellipse cx="6" cy="127" rx="7" ry="5.5" fill="#061220" />

        {/* Open book held in left hand */}
        {/* Left page */}
        <path d="M-14 110 Q-7 107 0 110 L0 136 Q-7 133 -14 136 Z" fill={`url(#lr-book-${uid})`} />
        {/* Right page */}
        <path d="M0 110 Q7 107 14 110 L14 136 Q7 133 0 136 Z" fill={`url(#lr-book-${uid})`} />
        {/* Book spine */}
        <line x1="0" y1="109" x2="0" y2="137" stroke="#c8a050" strokeWidth="1.8" strokeLinecap="round" />
        {/* Book cover edge glow */}
        <path d="M-14 110 Q-7 107 0 110 L0 136 Q-7 133 -14 136 Z"
          fill="none" stroke="#c8a050" strokeWidth="0.5" opacity="0.5" />
        <path d="M0 110 Q7 107 14 110 L14 136 Q7 133 0 136 Z"
          fill="none" stroke="#c8a050" strokeWidth="0.5" opacity="0.5" />
        {/* Text lines — left page */}
        {[116, 120, 124, 128].map((y) => (
          <line key={y} x1="-11" y1={y} x2="-2" y2={y - 0.5} stroke="#8fb0c8" strokeWidth="0.8" opacity="0.5" />
        ))}
        {/* Text lines — right page (with one highlighted line) */}
        {[116, 120, 124, 128].map((y, i) => (
          <line key={y} x1="3" y1={y} x2="11" y2={y} stroke={i === 1 ? "#f5c518" : "#8fb0c8"} strokeWidth={i === 1 ? 0.9 : 0.8} opacity={i === 1 ? 0.7 : 0.5} />
        ))}
        {/* Book bottom cover */}
        <path d="M-15 135 Q-7 132 0 135 L0 138 Q-7 135 -15 138 Z" fill="#1a5c3a" opacity="0.85" />
        <path d="M0 135 Q7 132 14 135 L14 138 Q7 135 0 138 Z" fill="#1a5c3a" opacity="0.85" />
        {/* Reading glow on book pages */}
        <ellipse cx="0" cy="123" rx="10" ry="12" fill="#4dd9c0" opacity="0.04" filter={`url(#lr-soft-${uid})`} />

        {/* ════════════════════════════════════
            RIGHT ARM — raised teaching gesture
        ════════════════════════════════════ */}
        {/* Shoulder */}
        <circle cx="87" cy="85" r="7" fill="#0d2a4a" />
        {/* Upper arm — angles upward */}
        <path d="M87 78 L87 88 L100 68 L100 58 Z" fill="#0a2240" />
        {/* Elbow joint */}
        <circle cx="100" cy="61" r="6.5" fill="#0d2a4a" />
        {/* Forearm pointing up */}
        <path d="M97 56 L103 66 L112 50 L106 40 Z" fill="#071a30" />
        {/* Wrist ring */}
        <ellipse cx="109" cy="43" rx="5.5" ry="5" transform="rotate(-35 109 43)" fill="#0d2a4a" />
        {/* Hand */}
        <ellipse cx="111" cy="39" rx="5.5" ry="5.5" transform="rotate(-35 111 39)" fill="#061220" />
        {/* Index finger pointing up */}
        <rect x="109" y="24" width="4" height="14" rx="2" fill="#0a2240" transform="rotate(-10 111 31)" />
        {/* Fingertip glow */}
        <circle cx="110" cy="22" r="2.8" fill="#f5c518" opacity="0.85" filter={`url(#lr-gold-glow-${uid})`} className="antenna-tip" />

        {/* Golden star above finger — TEACHING MOMENT */}
        <g filter={`url(#lr-star-${uid})`}>
          <path
            d="M110 6 L111.8 11.5 L117.5 11.5 L112.9 14.8 L114.6 20.3 L110 17 L105.4 20.3 L107.1 14.8 L102.5 11.5 L108.2 11.5 Z"
            fill="#f5c518" opacity="0.95"
          />
        </g>
        {/* Star inner highlight */}
        <path
          d="M110 8.5 L111.2 12.3 L115.2 12.3 L112.1 14.5 L113.2 18.3 L110 16 L106.8 18.3 L107.9 14.5 L104.8 12.3 L108.8 12.3 Z"
          fill="#fde68a" opacity="0.6"
        />
        {/* Star sparkles */}
        <circle cx="119" cy="7" r="1.5" fill="#fde68a" opacity="0.55" />
        <circle cx="101" cy="5" r="1.1" fill="#f5c518" opacity="0.4" />
        <circle cx="122" cy="16" r="0.9" fill="#fde68a" opacity="0.35" />
        <line x1="116" y1="4" x2="118" y2="2" stroke="#f5c518" strokeWidth="0.8" opacity="0.4" />
        <line x1="103" y1="8" x2="101" y2="6" stroke="#f5c518" strokeWidth="0.8" opacity="0.35" />

        {/* ════════════════════════════════════
            LEGS
        ════════════════════════════════════ */}
        {/* Hip connectors */}
        <rect x="25" y="131" width="18" height="5" rx="2.5" fill="#061220" />
        <rect x="57" y="131" width="18" height="5" rx="2.5" fill="#061220" />
        {/* Thighs */}
        <rect x="26" y="135" width="16" height="13" rx="5" fill="#0a2040" />
        <rect x="58" y="135" width="16" height="13" rx="5" fill="#0a2040" />
        {/* Knee rings */}
        <rect x="25" y="145" width="18" height="4" rx="2" fill="#0d2a4a" />
        <rect x="57" y="145" width="18" height="4" rx="2" fill="#0d2a4a" />
        {/* Shins */}
        <rect x="26" y="148" width="16" height="7" rx="4" fill="#071828" />
        <rect x="58" y="148" width="16" height="7" rx="4" fill="#071828" />
        {/* Feet */}
        <path d="M23 153 L45 153 L47 159 L21 159 Z" fill="#0a2240" />
        <path d="M55 153 L77 153 L79 159 L53 159 Z" fill="#0a2240" />
        {/* Foot gold accent line */}
        <line x1="25" y1="157" x2="43" y2="157" stroke="#f5c518" strokeWidth="0.6" opacity="0.3" />
        <line x1="57" y1="157" x2="75" y2="157" stroke="#f5c518" strokeWidth="0.6" opacity="0.3" />
      </svg>
    </div>
  );
}

export default LoginRobot;
