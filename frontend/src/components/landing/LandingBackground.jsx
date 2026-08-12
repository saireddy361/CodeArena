import { useMemo } from "react";

const PARTICLE_COUNT = 14;

export default function LandingBackground() {
  const particles = useMemo(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        left: `${(i * 7.4 + 3) % 96}%`,
        delay: `${(i % 7) * 1.4}s`,
        duration: `${9 + (i % 5) * 2.2}s`,
        scale: i % 3 === 0 ? 1.4 : 1,
      })),
    []
  );

  return (
    <div className="landing-bg" aria-hidden="true">
      <div className="landing-bg-mesh" />
      <div className="landing-bg-grid" />
      <div className="landing-bg-blobs">
        <span className="landing-blob landing-blob-1" />
        <span className="landing-blob landing-blob-2" />
        <span className="landing-blob landing-blob-3" />
      </div>
      <div className="landing-bg-particles">
        {particles.map((p, i) => (
          <span
            key={i}
            className="landing-particle"
            style={{
              left: p.left,
              animationDelay: p.delay,
              animationDuration: p.duration,
              "--p-scale": p.scale,
            }}
          />
        ))}
      </div>
    </div>
  );
}
