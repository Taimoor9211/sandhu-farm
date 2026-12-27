import { useEffect, useState } from "react";

const DOTS = 12;
const SHOW_MS = 2400;
const FADE_MS = 450;

export function SplashScreen({ ready, onDone }) {
  const [minimum, setMinimum] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinimum(true), SHOW_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || !minimum) return undefined;
    const fade = setTimeout(() => setLeaving(true), 0);
    const done = setTimeout(onDone, FADE_MS);
    return () => {
      clearTimeout(fade);
      clearTimeout(done);
    };
  }, [ready, minimum, onDone]);

  return <SplashView leaving={leaving} />;
}

export function SplashView({ leaving = false }) {
  return (
    <div role="status" aria-label="Loading" className={`splash fixed inset-0 z-[110] grid place-items-center overflow-hidden ${leaving ? "splash-out" : ""}`}>
      <div className="splash-orbit relative grid place-items-center">
        <div className="splash-glow absolute rounded-full" aria-hidden="true" />
        <div className="splash-dots absolute inset-0 rounded-full" aria-hidden="true">
          {Array.from({ length: DOTS }, (_, i) => (
            <span
              key={i}
              className="splash-dot"
              style={{
                "--a": `${(360 / DOTS) * i}deg`,
                "--d": `${(i * 1.6) / DOTS}s`,
                "--dot-color": i % 4 === 0 ? "var(--color-wheat-600)" : "var(--color-fern-600)",
              }}
            />
          ))}
        </div>
        <div className="splash-card relative z-10 grid place-items-center rounded-full">
          <img src="/sandhu-farm-logo.png" alt="" width="192" height="192" className="splash-logo size-full select-none object-contain" draggable="false" />
        </div>
      </div>
    </div>
  );
}
