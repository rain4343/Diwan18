import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { User, Lock } from "lucide-react";

const ku: React.CSSProperties = { fontFamily: "'Noto Kufi Arabic', sans-serif" };

export default function Login() {
  const { login } = useAuth();
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<"user" | "pass" | null>(null);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    document.title = "E-Diwan | چوونەژوورەوە";
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
      navigate("/");
    } catch (err: any) {
      setError(err.message ?? "هەڵەیەک ڕوویدا");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div dir="rtl" className="ed-login min-h-[100dvh] overflow-hidden text-white">
      {/* Background layers */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="ed-login-glow ed-login-glow-one" />
        <div className="ed-login-glow ed-login-glow-two" />
        <div className="ed-login-glow ed-login-glow-three" />
        <div className="ed-login-grid" />
      </div>

      <main className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-10 -mt-16">

        {/* ── Brand: Ministry of Education logo ── */}
        <div className="mb-6 flex flex-col items-center justify-center">
          <div className="relative">
            <div className="absolute inset-0 -m-6 rounded-full bg-[#f5d681]/10 blur-3xl" />
            {/* Clip bottom ~22% of image to hide embedded dark text */}
            <div className="relative overflow-hidden" style={{ height: "9.5rem" }}>
              <img
                src={`${import.meta.env.BASE_URL}moe-logo.png`}
                alt="وەزارەتی پەروەردە"
                className="h-[14rem] w-[14rem] object-contain object-top drop-shadow-2xl sm:h-[16rem] sm:w-[16rem]"
                style={{ marginTop: 0 }}
              />
            </div>
          </div>
          {/* White bold text replacing embedded logo text */}
          <p className="mt-3 text-[17px] font-extrabold text-white drop-shadow" style={ku}>
            وەزارەتی پەروەردە
          </p>
          <p className="mt-0.5 text-[11px] font-bold tracking-[0.18em] text-white/90 drop-shadow" style={{ direction: "ltr" }}>
            MINISTRY OF EDUCATION
          </p>
        </div>

        {/* ── Portal label ── */}
        <div className="mb-7 text-center" style={ku}>
          <p className="text-[11px] font-extrabold tracking-[0.28em] text-white" style={{ direction: "ltr" }}>
            E-DIWAN PORTAL
          </p>
          <p className="mt-1 text-[16px] font-extrabold text-[#34d399]">
            بەڕێوەبەرێتی پەروەردەی شارباژێڕ
          </p>
        </div>

        {/* ── Login card ── */}
        <div className="ed-login-card w-full max-w-[340px] rounded-[24px] p-5 sm:p-7">
          {error && (
            <div
              data-testid="status-login-error"
              className="mb-5 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-center text-xs text-red-200"
              style={ku}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="relative">
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#56cdb8]">
                <User size={18} />
              </span>
              <input
                id="login-username"
                data-testid="input-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onFocus={() => setFocused("user")}
                onBlur={() => setFocused(null)}
                required
                autoComplete="username"
                placeholder="ناوی بەکارهێنەر"
                className="ed-login-input w-full rounded-xl py-3.5 pr-11 pl-4 text-base outline-none transition-all"
                style={{
                  ...ku,
                  borderColor: focused === "user" ? "#56cdb8" : undefined,
                  boxShadow: focused === "user" ? "0 0 0 3px rgba(86,205,184,.18)" : undefined,
                }}
              />
            </div>

            <div>
              <div className="relative">
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#e8bd62]">
                  <Lock size={18} />
                </span>
                <input
                  id="login-password"
                  data-testid="input-password"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocused("pass")}
                  onBlur={() => setFocused(null)}
                  required
                  autoComplete="current-password"
                  placeholder="ووشەی نهێنی"
                  className="ed-login-input w-full rounded-xl py-3.5 pr-11 pl-4 text-base outline-none transition-all"
                  style={{
                    ...ku,
                    borderColor: focused === "pass" ? "#e8bd62" : undefined,
                    boxShadow: focused === "pass" ? "0 0 0 3px rgba(232,189,98,.18)" : undefined,
                  }}
                />
              </div>
              <label className="mt-2 flex w-full cursor-pointer items-center justify-start gap-2 select-none" style={ku}>
                <span className="text-[12px] text-white/80">ووشەی نهێنی خۆت ببینە</span>
                <input
                  type="checkbox"
                  checked={showPass}
                  onChange={(e) => setShowPass(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#56cdb8]"
                />
              </label>
            </div>

            <button
              type="submit"
              data-testid="button-login"
              disabled={loading}
              className="ed-login-button mt-1 flex w-full items-center justify-center gap-3 rounded-xl py-3.5 text-base font-extrabold transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-wait disabled:opacity-60"
              style={ku}
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#102b35]/30 border-t-[#102b35]" />
                  چاوەڕێ بکە...
                </>
              ) : (
                <>
                  چوونەژوورەوە
                  <span aria-hidden="true">←</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-[11px] font-light text-white" style={{ direction: "ltr" }}>
          Ahmad Samad © 2026
        </p>
      </main>
    </div>
  );
}
