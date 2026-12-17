import { useId, type CSSProperties } from "react";

interface FeedbackIconProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * Icône vectorielle d'avis utilisateurs : bulle principale avec lignes de texte,
 * bulle secondaire et pouce levé.
 */
export function FeedbackIcon({ className, style }: FeedbackIconProps) {
  const id = useId();
  const frontMaskId = `${id}-front`;
  const backMaskId = `${id}-back`;

  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <mask id={frontMaskId}>
          <rect width="24" height="24" fill="white" />
          <line x1="8" y1="4.2" x2="13.4" y2="4.2" stroke="black" strokeWidth="1.35" strokeLinecap="round" />
          <line x1="8" y1="6.7" x2="16.4" y2="6.7" stroke="black" strokeWidth="1.35" strokeLinecap="round" />
          <line x1="8" y1="9.2" x2="16.4" y2="9.2" stroke="black" strokeWidth="1.35" strokeLinecap="round" />
        </mask>
        <mask id={backMaskId}>
          <rect width="24" height="24" fill="white" />
          <path
            d="M7.6 1.4H16.8C18.015 1.4 19 2.385 19 3.6V9.6C19 10.815 18.015 11.8 16.8 11.8H10.5L6.5 14.8V11.73C5.86 11.43 5.4 10.78 5.4 10.02V3.6C5.4 2.385 6.385 1.4 7.6 1.4Z"
            fill="black"
            stroke="black"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Bulle secondaire arrière (droite) */}
      <path
        d="M14.2 6.8H20.1C20.984 6.8 21.7 7.516 21.7 8.4V13.4C21.7 14.284 20.984 15 20.1 15H19.7L20.9 17.6L17.9 15H14.2C13.316 15 12.6 14.284 12.6 13.4V8.4C12.6 7.516 13.316 6.8 14.2 6.8Z"
        fill="currentColor"
        mask={`url(#${backMaskId})`}
      />

      {/* Bulle principale (haut gauche) */}
      <path
        d="M7.6 1.4H16.8C18.015 1.4 19 2.385 19 3.6V9.6C19 10.815 18.015 11.8 16.8 11.8H10.5L6.5 14.8V11.73C5.86 11.43 5.4 10.78 5.4 10.02V3.6C5.4 2.385 6.385 1.4 7.6 1.4Z"
        fill="var(--feedback-icon-accent, #4a83b5)"
        mask={`url(#${frontMaskId})`}
      />

      {/* Pouce levé (bas) */}
      <rect x="3.5" y="17.6" width="2.1" height="4.9" rx="0.45" fill="currentColor" />
      <path
        d="M6.8 17.5L9.3 13.2C9.65 12.6 10.55 12.65 10.82 13.28C10.97 13.63 10.92 14.04 10.72 14.42L10.1 15.6H13.9C14.78 15.6 15.42 16.42 15.22 17.28L14.32 21.15C14.12 21.95 13.4 22.5 12.58 22.5H7.6C7.16 22.5 6.8 22.14 6.8 21.7V17.5Z"
        fill="currentColor"
      />
    </svg>
  );
}
