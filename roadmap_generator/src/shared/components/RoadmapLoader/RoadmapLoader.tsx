import type { CSSProperties } from "react";
import styles from "./RoadmapLoader.module.scss";

function LoaderGraphic({ size = 96, small = false }: { size?: number; small?: boolean }) {
  return (
    <span className={`${styles.ld} ${small ? styles.s : ""}`} style={{ "--s": `${size}px` } as CSSProperties} role="img" aria-label="Chargement en cours">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id="roadmap-loader-arc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0ea5e9" /><stop offset="1" stopColor="#10b981" /></linearGradient>
          <radialGradient id="roadmap-loader-core" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#7dd3fc" /><stop offset=".55" stopColor="#0ea5e9" /><stop offset="1" stopColor="#006591" /></radialGradient>
          <radialGradient id="roadmap-loader-halo"><stop offset="0" stopColor="#0ea5e9" stopOpacity=".55" /><stop offset="1" stopColor="#0ea5e9" stopOpacity="0" /></radialGradient>
        </defs>
        <circle className={styles.halo} cx="60" cy="60" r="34" fill="url(#roadmap-loader-halo)" />
        <circle className={`${styles.rg} ${styles.fine}`} cx="60" cy="60" r="56" fill="none" stroke="#0ea5e9" strokeOpacity=".45" strokeWidth="1" strokeDasharray="1 7" strokeLinecap="round" />
        <g className={`${styles.o1} ${styles.fine}`}><circle cx="60" cy="4" r="6" fill="#0ea5e9" fillOpacity=".2" /><circle cx="60" cy="4" r="3" fill="#0ea5e9" /></g>
        <circle className={styles.ring} cx="60" cy="60" r="42" fill="none" stroke="#006591" strokeOpacity=".14" strokeWidth="2" />
        <g className={`${styles.o2} ${styles.fine}`}><circle cx="102" cy="60" r="3.5" fill="#10b981" /></g>
        <circle className={styles.arc} cx="60" cy="60" r="42" fill="none" stroke="url(#roadmap-loader-arc)" strokeWidth="4" strokeLinecap="round" strokeDasharray="80 184" />
        <g className={`${styles.net} ${styles.fine}`}>
          <line x1="60" y1="60" x2="60" y2="33" /><line x1="60" y1="60" x2="83.4" y2="73.5" /><line x1="60" y1="60" x2="36.6" y2="73.5" />
          <circle className={styles.nd} style={{ "--d": "0s" } as CSSProperties} cx="60" cy="33" r="2.6" />
          <circle className={styles.nd} style={{ "--d": ".8s" } as CSSProperties} cx="83.4" cy="73.5" r="2.6" />
          <circle className={styles.nd} style={{ "--d": "1.6s" } as CSSProperties} cx="36.6" cy="73.5" r="2.6" />
        </g>
        <circle className={styles.core} cx="60" cy="60" r="13" fill="url(#roadmap-loader-core)" />
        <path className={styles.spk} d="M60 52l2.2 5.8L68 60l-5.8 2.2L60 68l-2.2-5.8L52 60l5.8-2.2z" fill="#fff" />
      </svg>
    </span>
  );
}

export function RoadmapSplashLoader({ progress }: { progress: number }) {
  return (
    <main className={styles.spl} role="status" aria-live="polite" aria-busy="true">
      <div className={styles.grid} />
      {[
        ["22%", "30%", "0s", "30px", "-40px"], ["75%", "26%", "1.5s", "-30px", "40px"],
        ["30%", "70%", "3s", "40px", "30px"], ["70%", "72%", "4.5s", "-40px", "-30px"],
        ["50%", "18%", "6s", "20px", "30px"], ["14%", "52%", "2s", "40px", "20px"], ["88%", "54%", "5s", "-20px", "-40px"],
      ].map(([left, top, delay, x, y]) => <span className={styles.pt} style={{ left, top, "--d": delay, "--x": x, "--y": y } as CSSProperties} key={`${left}-${top}`} />)}
      <LoaderGraphic size={180} />
      <div className={styles.wm}>RoadmapAI</div>
      <div className={styles.st}>
        <span style={{ "--d": "0s" } as CSSProperties}>Préparation de votre espace…</span>
        <span style={{ "--d": "4s" } as CSSProperties}>Chargement de vos roadmaps…</span>
        <span style={{ "--d": "8s" } as CSSProperties}>Presque prêt…</span>
      </div>
      <div className={styles.mono}><span>Initialisation</span><span className={styles.pc} style={{ "--p": Math.round(progress) } as CSSProperties} /></div>
      <div className={styles.tl}><span style={{ width: `${Math.max(2, Math.min(100, progress))}%` }} /></div>
      <span className={styles.sr}>Chargement de la page</span>
    </main>
  );
}

export function RoadmapMiniLoader({ progress }: { progress: number }) {
  return <span className={styles.mini} role="status" aria-label={`Chargement de la page : ${Math.round(progress)} %`}><LoaderGraphic size={38} small /><span>{Math.round(progress)} %</span></span>;
}

export function RoadmapActivityLoader({ title, description }: { title: string; description?: string }) {
  return <div className={styles.activity} role="status" aria-live="polite"><LoaderGraphic size={96} /><strong>{title}</strong>{description ? <span>{description}</span> : null}</div>;
}
