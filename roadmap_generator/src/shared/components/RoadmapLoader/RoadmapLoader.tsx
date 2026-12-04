import { useEffect, useId, useState, type CSSProperties } from "react";
import { useSmoothProgress } from "../../hooks/useSmoothProgress";
import styles from "./RoadmapLoader.module.scss";

type LoaderGraphicVariant = "default" | "small" | "xs";

function LoaderGraphic({
  size = 96,
  small = false,
  variant,
}: {
  size?: number;
  small?: boolean;
  variant?: LoaderGraphicVariant;
}) {
  const idPrefix = useId();
  const arcId = `${idPrefix}-arc`;
  const coreId = `${idPrefix}-core`;
  const haloId = `${idPrefix}-halo`;
  const resolvedVariant: LoaderGraphicVariant = variant ?? (small ? "small" : "default");
  const variantClass = resolvedVariant === "xs"
    ? styles.xs
    : resolvedVariant === "small"
      ? styles.s
      : "";

  return (
    <span className={`${styles.ld} ${variantClass}`} style={{ "--s": `${size}px` } as CSSProperties} role="img" aria-label="Chargement en cours">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id={arcId} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0ea5e9" /><stop offset="1" stopColor="#10b981" /></linearGradient>
          <radialGradient id={coreId} cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#7dd3fc" /><stop offset=".55" stopColor="#0ea5e9" /><stop offset="1" stopColor="#006591" /></radialGradient>
          <radialGradient id={haloId}><stop offset="0" stopColor="#0ea5e9" stopOpacity=".55" /><stop offset="1" stopColor="#0ea5e9" stopOpacity="0" /></radialGradient>
        </defs>
        <circle className={styles.halo} cx="60" cy="60" r="34" fill={`url(#${haloId})`} />
        <circle className={`${styles.rg} ${styles.fine}`} cx="60" cy="60" r="56" fill="none" stroke="#0ea5e9" strokeOpacity=".45" strokeWidth="1" strokeDasharray="1 7" strokeLinecap="round" />
        <g className={`${styles.o1} ${styles.fine}`}><circle cx="60" cy="4" r="6" fill="#0ea5e9" fillOpacity=".2" /><circle cx="60" cy="4" r="3" fill="#0ea5e9" /></g>
        <circle className={styles.ring} cx="60" cy="60" r="42" fill="none" stroke="#006591" strokeOpacity=".14" strokeWidth="2" />
        <g className={`${styles.o2} ${styles.fine}`}><circle cx="102" cy="60" r="3.5" fill="#10b981" /></g>
        <circle className={styles.arc} cx="60" cy="60" r="42" fill="none" stroke={`url(#${arcId})`} strokeWidth="4" strokeLinecap="round" strokeDasharray="80 184" />
        <g className={`${styles.net} ${styles.fine}`}>
          <line x1="60" y1="60" x2="60" y2="33" /><line x1="60" y1="60" x2="83.4" y2="73.5" /><line x1="60" y1="60" x2="36.6" y2="73.5" />
          <circle className={styles.nd} style={{ "--d": "0s" } as CSSProperties} cx="60" cy="33" r="2.6" />
          <circle className={styles.nd} style={{ "--d": ".8s" } as CSSProperties} cx="83.4" cy="73.5" r="2.6" />
          <circle className={styles.nd} style={{ "--d": "1.6s" } as CSSProperties} cx="36.6" cy="73.5" r="2.6" />
        </g>
        <circle className={styles.core} cx="60" cy="60" r="13" fill={`url(#${coreId})`} />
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

export interface GenerationLoaderPhase {
  id: string;
  label: string;
  state: "pending" | "active" | "done";
}

export function RoadmapGenerationLoader({
  title,
  subtitle,
  statusLabel,
  progress,
  phases,
  hint,
  headingId,
  estimateLabel,
  completed = false,
  plain = false,
}: {
  title: string;
  subtitle?: string;
  statusLabel: string;
  progress: number;
  phases: GenerationLoaderPhase[];
  hint?: string;
  headingId?: string;
  estimateLabel?: string;
  completed?: boolean;
  plain?: boolean;
}) {
  const clamped = completed ? 100 : Math.max(2, Math.min(100, Math.round(progress)));

  return (
    <div className={plain ? styles.panelPlain : styles.panel} role="status" aria-live="polite">
      <div className={styles.panelHeader}>
        {completed ? (
          <span className={styles.phaseDone} style={{ width: "56px", height: "56px" }} aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5L20 7" />
            </svg>
          </span>
        ) : (
          <LoaderGraphic size={88} />
        )}
        <div className={styles.panelHeaderCopy}>
          <h2 id={headingId}>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>

      <div className={styles.progressTrack} aria-hidden="true">
        <span
          className={`${styles.progressFill} ${completed ? styles.progressFillDone : ""}`}
          style={{ width: `${clamped}%` }}
        />
      </div>

      <div className={styles.progressMeta}>
        <span>{statusLabel}</span>
        <span className={styles.progressPercent}>{clamped} %</span>
        {estimateLabel ? <span>{estimateLabel}</span> : null}
      </div>

      <ul className={styles.phaseList}>
        {phases.map((phase) => (
          <li className={styles.phaseItem} key={phase.id}>
            <span className={styles.phaseIcon} aria-hidden="true">
              {phase.state === "done" ? (
                <span className={styles.phaseDone}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                </span>
              ) : phase.state === "active" ? (
                <LoaderGraphic size={22} variant="xs" />
              ) : (
                <span className={styles.phasePending} />
              )}
            </span>
            <span
              className={`${styles.phaseLabel} ${
                phase.state === "active"
                  ? styles.phaseLabelActive
                  : phase.state === "done"
                    ? styles.phaseLabelDone
                    : ""
              }`}
            >
              {phase.label}
            </span>
          </li>
        ))}
      </ul>

      {hint ? <p className={styles.panelHint}>{hint}</p> : null}
    </div>
  );
}

export function RoadmapAdaptationLoader({
  title,
  statusMessage,
  progressLabel,
  progress,
  bars,
  hint,
  headingId,
}: {
  title: string;
  statusMessage: string;
  progressLabel: string;
  progress: number;
  bars?: string[];
  hint?: string;
  headingId?: string;
}) {
  const clamped = Math.max(4, Math.min(100, Math.round(progress)));

  return (
    <div className={styles.panel} role="status" aria-live="polite">
      <div className={styles.panelHeader}>
        <LoaderGraphic size={56} />
        <div className={styles.panelHeaderCopy}>
          <h2 id={headingId}>{title}</h2>
          <p className={styles.adaptStatusLine} key={statusMessage}>{statusMessage}</p>
        </div>
      </div>

      {bars && bars.length > 0 ? (
        <div className={styles.adaptBars} aria-hidden="true">
          {bars.map((label, index) => (
            <div className={styles.adaptBar} key={`${label}-${index}`} style={{ "--d": `${index * 0.45}s` } as CSSProperties}>
              <span>{label}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.progressTrack} aria-hidden="true">
          <span className={styles.progressFill} style={{ width: `${clamped}%` }} />
        </div>
      )}

      <div className={styles.progressMeta}>
        <span>{progressLabel}</span>
        <span className={styles.progressPercent}>{clamped} %</span>
      </div>

      {hint ? <p className={styles.panelHint}>{hint}</p> : null}
    </div>
  );
}

export function TimedAdaptationLoader({
  title,
  messages,
  bars,
  progressLabel,
  hint,
}: {
  title: string;
  messages: string[];
  bars: string[];
  progressLabel: string;
  hint: string;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const progress = useSmoothProgress(true, 12, 95);

  useEffect(() => {
    if (messages.length <= 1) return;
    const timer = window.setInterval(() => {
      setStepIndex((current) => (current + 1 < messages.length ? current + 1 : current));
    }, 3200);
    return () => window.clearInterval(timer);
  }, [messages.length]);

  return (
    <RoadmapAdaptationLoader
      title={title}
      statusMessage={messages[stepIndex] ?? messages[0] ?? ""}
      progressLabel={progressLabel}
      progress={progress}
      bars={bars}
      hint={hint}
    />
  );
}
