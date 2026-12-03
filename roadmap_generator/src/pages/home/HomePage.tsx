import { useCallback, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Link } from "react-router";
import "./homeReference.css";
import { useHomeScrollAnimations, useShowcaseStepAnimation } from "./useHomeAnimations";

const SHOWCASE_STEPS = [
  {
    id: "step-generate",
    panelId: "panel-generate",
    num: "01",
    title: "Une roadmap sur mesure",
    description:
      "Décrivez votre objectif, votre niveau, votre temps par semaine et la durée visée : RoadmapAI construit un parcours complet en quelques instants.",
    tags: ["Domaine", "Niveau", "Temps disponible", "Durée visée"],
  },
  {
    id: "step-track",
    panelId: "panel-track",
    num: "02",
    title: "Des étapes à cocher, une progression visible",
    description:
      "Chaque étape est découpée en sous-tâches concrètes. Cochez, la progression suit, et des messages vous encouragent à chaque palier.",
    tags: ["Sous-tâches", "Progression", "Encouragements"],
  },
  {
    id: "step-resources",
    panelId: "panel-resources",
    num: "03",
    title: "Des ressources choisies pour chaque étape",
    description:
      "Articles et vidéos sélectionnés, aperçu avant d’ouvrir, favoris. Une ressource ne convient pas ? Régénérez-les, avec ou sans consigne.",
    tags: ["Aperçu intégré", "Favoris", "Régénération"],
  },
  {
    id: "step-adapt",
    panelId: "panel-adapt",
    num: "04",
    title: "Un plan qui suit votre vie",
    description:
      "Votre disponibilité change ? Adaptez la suite. Retrouvez les anciennes versions d’une étape et annulez la dernière adaptation si besoin.",
    tags: ["Adapter la suite", "Historique", "Annulation"],
  },
] as const;

const MARQUEE_DOMAINS = [
  "Langues",
  "Programmation",
  "Design",
  "Marketing",
  "Photographie",
  "Musique",
  "Entrepreneuriat",
  "Finances personnelles",
  "Sciences",
  "Écriture",
  "Cuisine",
  "Sport et santé",
] as const;

const PROBLEM_WITHOUT = [
  "Des dizaines d’onglets et de vidéos, sans ordre",
  "Aucune idée de par où commencer",
  "Des heures perdues à configurer un outil",
  "Impossible de mesurer ses progrès",
  "Un plan qui devient obsolète dès que votre rythme change",
] as const;

const PROBLEM_WITH = [
  "Un parcours ordonné, généré en quelques instants",
  "Des étapes découpées en sous-tâches concrètes",
  "Zéro configuration : décrivez votre objectif, c’est tout",
  "Une progression visible et des encouragements",
  "Une suite qui s’adapte à votre rythme",
] as const;

const FAQ_ITEMS = [
  {
    question: "Qu’est-ce qu’une génération ?",
    answer:
      "Une génération correspond à la création d’une nouvelle roadmap à partir de votre objectif. Le plan de départ en inclut 3.",
  },
  {
    question: "Qu’est-ce qu’une adaptation ?",
    answer:
      "Adapter la suite ajuste les étapes restantes de votre roadmap, par exemple quand votre disponibilité change. Le plan de départ en inclut 10. Vous pouvez consulter l’historique et annuler la dernière adaptation.",
  },
  {
    question: "Puis-je renouveler seulement les ressources ?",
    answer:
      "Oui. Vous pouvez régénérer les ressources d’une étape, avec ou sans consigne, sans modifier l’étape elle-même.",
  },
  {
    question: "Faut-il configurer quelque chose ?",
    answer:
      "Non. Vous décrivez votre objectif, votre niveau et le temps dont vous disposez : RoadmapAI s’occupe du reste.",
  },
  {
    question: "Quels sujets puis-je apprendre ?",
    answer:
      "N’importe lesquels : langues, programmation, création, business, sciences… Vous décrivez l’objectif, la roadmap s’adapte.",
  },
] as const;

function BrandMark() {
  return (
    <span className="lg">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM6 15V9a4 4 0 014-4h4M18 9v6a4 4 0 01-4 4h-4" />
      </svg>
    </span>
  );
}

function ArrowRightIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      className="arrow-right"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function CheckIcon({ size = 14, strokeWidth = 3 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

function SparkleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" />
    </svg>
  );
}

function PlayCircleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM10 8l6 4-6 4z" />
    </svg>
  );
}

function ArticleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}

function RefreshIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 12a8 8 0 11-3-6.2M20 4v5h-5" />
    </svg>
  );
}

function UndoIcon({ size = 17 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />
    </svg>
  );
}

function HistoryIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 109-9M3 4v5h5M12 7v5l3 2" />
    </svg>
  );
}

function BookOpenIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 5h7a2 2 0 012 2v12a2 2 0 00-2-2H3zM21 5h-7a2 2 0 00-2 2v12a2 2 0 012-2h7z" />
    </svg>
  );
}

function ChecklistIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 4h6v3H9zM7 6H5v15h14V6h-2M9 13l2 2 4-4" />
    </svg>
  );
}

export function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [isShowcasePaused, setIsShowcasePaused] = useState(false);
  const [isShowcaseVisible, setIsShowcaseVisible] = useState(false);

  const handleAdvanceStep = useCallback(() => {
    setActiveStep((prev) => (prev + 1) % SHOWCASE_STEPS.length);
  }, []);

  const handleAnchorClick = useCallback((event: MouseEvent<HTMLAnchorElement>, targetId: string) => {
    const page = pageRef.current;
    if (!page) return;
    const target = page.querySelector<HTMLElement>(`#${targetId}`);
    if (!target) return;

    event.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, []);

  const handleStepKeyDown = useCallback((event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      nextIdx = (idx + 1) % SHOWCASE_STEPS.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIdx = (idx - 1 + SHOWCASE_STEPS.length) % SHOWCASE_STEPS.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = SHOWCASE_STEPS.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      setActiveStep(nextIdx);
      const nextTab = pageRef.current?.querySelector<HTMLButtonElement>(
        `.si[data-step="${nextIdx}"]`,
      );
      nextTab?.focus();
    }
  }, []);

  useHomeScrollAnimations({
    pageRef,
    onShowcaseVisibilityChange: setIsShowcaseVisible,
  });

  useShowcaseStepAnimation({
    pageRef,
    activeStep,
    isPaused: isShowcasePaused,
    isVisible: isShowcaseVisible,
    onAdvanceStep: handleAdvanceStep,
  });

  return (
    <div ref={pageRef} className="homeReference">
      <div className="app" id="top">
        <header className="nav">
          <a href="#top" className="logo" onClick={(e) => handleAnchorClick(e, "top")}>
            <BrandMark />
            RoadmapAI
          </a>
          <nav className="nl" aria-label="Sections">
            <a href="#fonctionnalites" onClick={(e) => handleAnchorClick(e, "fonctionnalites")}>
              Fonctionnalités
            </a>
            <a href="#fonctionnement" onClick={(e) => handleAnchorClick(e, "fonctionnement")}>
              Comment ça marche
            </a>
            <a href="#tarifs" onClick={(e) => handleAnchorClick(e, "tarifs")}>
              Tarifs
            </a>
            <a href="#faq" onClick={(e) => handleAnchorClick(e, "faq")}>
              FAQ
            </a>
          </nav>
          <div className="na">
            <Link to="/login" className="btn t sm">
              Se connecter
            </Link>
            <Link to="/register" className="btn sm">
              <span>
                Commencer<span className="hd"> gratuitement</span>
              </span>
            </Link>
          </div>
        </header>

        <section className="hero">
          <span
            className="orb"
            style={{ width: 520, height: 520, background: "#bfe3f7", left: -120, top: -80 }}
          />
          <span
            className="orb"
            style={{ width: 460, height: 460, background: "#c9f3e1", right: -100, top: 60 }}
          />
          <svg className="arcs" viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true">
            <path d="M250 60C120 140 120 300 330 400" />
            <path d="M1190 60C1320 140 1320 300 1110 400" />
          </svg>

          <span className="fb" style={{ left: "7%", top: 130, color: "#0ea5e9" }}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" />
            </svg>
          </span>
          <span className="fb" style={{ left: "2%", top: 230, color: "#10b981" }}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 5h8M8 3v2M6 5c0 4 3 7 6 8M12 5c0 4-3 7-6 8M13 21l4-10 4 10M14.5 18h5" />
            </svg>
          </span>
          <span className="fb" style={{ left: "12%", top: 380, color: "#f59e0b" }}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z" />
            </svg>
          </span>
          <span className="fb" style={{ left: "88%", top: 70, color: "#7c5cfc" }}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
            </svg>
          </span>
          <span className="fb" style={{ left: "94%", top: 240, color: "#f43f5e" }}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </span>
          <span className="fb" style={{ left: "83%", top: 390, color: "#0d9488" }}>
            <BookOpenIcon size={26} />
          </span>

          <div className="wrap" style={{ position: "relative", zIndex: 2 }}>
            <span className="badge">
              <span className="badgeSheen" aria-hidden="true" />
              <SparkleIcon size={15} />
              Plateforme d’apprentissage assistée par IA
            </span>

            <h1 className="h0">
              <span className="w1">Transformez</span> <span className="w1">chaque</span>{" "}
              <span className="w1">objectif</span>
              <br />
              <span className="w1 grad">en</span> <span className="w1 grad">un</span>{" "}
              <span className="w1 grad">parcours</span> <span className="w1 grad">qui</span>{" "}
              <span className="w1 grad">avance</span>
            </h1>

            <p className="lead">
              RoadmapAI génère une roadmap personnalisée avec des étapes, des sous-tâches et des
              ressources choisies pour vous, puis vous aide à avancer sans aucune configuration.
            </p>

            <div className="hc">
              <Link to="/register" className="btn lg2">
                Créer ma première roadmap <ArrowRightIcon size={18} />
              </Link>
              <a
                href="#fonctionnalites"
                className="btn lg2 g"
                onClick={(e) => handleAnchorClick(e, "fonctionnalites")}
              >
                <PlayCircleIcon size={18} />
                Voir comment ça marche
              </a>
            </div>

            <div className="ht">
              <span>
                <CheckIcon size={16} />
                Zéro configuration
              </span>
              <span>
                <CheckIcon size={16} />
                Ressources choisies pour vous
              </span>
              <span>
                <CheckIcon size={16} />
                Un plan qui suit votre rythme
              </span>
            </div>
          </div>

          <div className="stage">
            <span className="fc" style={{ left: -6, top: 150 }}>
              <i style={{ background: "#10b981" }}>
                <CheckIcon size={15} />
              </i>
              Sous-tâche terminée
            </span>
            <span className="fc" style={{ right: -6, top: 90 }}>
              <i style={{ background: "#0ea5e9" }}>
                <SparkleIcon size={15} />
              </i>
              Étapes adaptées à votre rythme
            </span>
            <span className="fc" style={{ right: 40, bottom: 60 }}>
              <i style={{ background: "#f59e0b" }}>
                <BookOpenIcon size={15} />
              </i>
              3 nouvelles ressources
            </span>

            <div className="dev">
              <div className="db">
                <i />
                <i />
                <i />
                <span>Roadmap · Apprendre Python en 3 mois</span>
              </div>
              <div className="dm">
                <aside className="dsd">
                  <b>
                    <ChecklistIcon size={16} />
                    Tableau de bord
                  </b>
                  <b className="on">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM6 15V9a4 4 0 014-4h4M18 9v6a4 4 0 01-4 4h-4" />
                    </svg>
                    Roadmaps
                  </b>
                  <b>
                    <BookOpenIcon size={16} />
                    Ressources
                  </b>
                  <b>
                    <HistoryIcon size={16} />
                    Historique
                  </b>
                </aside>

                <div className="dc">
                  <div className="dh">
                    <div>
                      <h3>Apprendre Python en 3 mois</h3>
                      <small>Étape 3 sur 6 · Niveau débutant</small>
                    </div>
                    <span className="pl">Prête</span>
                  </div>
                  <div className="pb">
                    <i className="pbFill" />
                  </div>
                  <div className="dg">
                    <div>
                      <div className="rw">
                        <span className="ci d">
                          <CheckIcon size={13} />
                        </span>
                        <div>
                          Poser les fondations<small>Syntaxe, types, fonctions</small>
                        </div>
                      </div>
                      <div className="rw">
                        <span className="ci d">
                          <CheckIcon size={13} />
                        </span>
                        <div>
                          Pratiquer sur des cas concrets<small>Exercices guidés</small>
                        </div>
                      </div>
                      <div className="rw cur">
                        <span className="ci c" />
                        <div>
                          Manipuler des données<small>2 sur 3 sous-tâches terminées</small>
                        </div>
                      </div>
                      <div className="rw">
                        <span className="ci" />
                        <div>
                          Réaliser un premier projet<small>À venir</small>
                        </div>
                      </div>
                    </div>

                    <div className="dside">
                      <div className="rg">
                        <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
                          <circle
                            cx="48"
                            cy="48"
                            r="21"
                            fill="none"
                            stroke="#e3e9ef"
                            strokeWidth="9"
                            transform="scale(1.4) translate(-20 -20)"
                          />
                          <circle
                            className="ring"
                            cx="48"
                            cy="48"
                            r="21"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray="132"
                            strokeDashoffset="58"
                            transform="scale(1.4) translate(-20 -20) rotate(-90 48 48)"
                          />
                        </svg>
                      </div>
                      <div className="rs">
                        <span className="ic" style={{ background: "#e3f2fb", color: "#006591" }}>
                          <ArticleIcon size={16} />
                        </span>
                        <div>
                          Les listes en Python
                          <small style={{ display: "block", fontWeight: 500, color: "#4d5d6c" }}>
                            Article
                          </small>
                        </div>
                      </div>
                      <div className="rs">
                        <span className="ic" style={{ background: "#e6eaff", color: "#3342b8" }}>
                          <PlayCircleIcon size={16} />
                        </span>
                        <div>
                          Boucles et conditions
                          <small style={{ display: "block", fontWeight: 500, color: "#4d5d6c" }}>
                            Vidéo
                          </small>
                        </div>
                      </div>
                      <div className="rs">
                        <span className="ic" style={{ background: "#e3f2fb", color: "#006591" }}>
                          <ArticleIcon size={16} />
                        </span>
                        <div>
                          Lire un fichier CSV
                          <small style={{ display: "block", fontWeight: 500, color: "#4d5d6c" }}>
                            Article
                          </small>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mq">
          <p className="mqh">Pour apprendre à peu près tout</p>
          <div className="mt">
            <span>
              {MARQUEE_DOMAINS.map((domain) => (
                <span key={domain} style={{ display: "contents" }}>
                  {domain}
                  <em>✦</em>
                </span>
              ))}
            </span>
            <span aria-hidden="true">
              {MARQUEE_DOMAINS.map((domain) => (
                <span key={`dup-${domain}`} style={{ display: "contents" }}>
                  {domain}
                  <em>✦</em>
                </span>
              ))}
            </span>
          </div>
        </div>

        <section className="sec w" id="probleme">
          <div className="wrap">
            <div className="ct">
              <span className="eb">Le problème</span>
              <h2 className="h2">Apprendre seul, c’est souvent avancer dans le brouillard.</h2>
              <p className="lead">
                On sait ce qu’on veut apprendre, rarement par où commencer. L’énergie part avant
                même la première leçon.
              </p>
            </div>

            <div>
              <svg className="pv" viewBox="0 0 1100 200" aria-hidden="true">
                <path
                  className="g"
                  d="M20 120C70 10 130 200 190 100S260 10 310 120 380 200 440 90 500 50 520 110"
                />
                <path className="b" d="M520 110C560 110 580 100 620 100H1060" />
                <circle className="dtRing" cx="650" cy="100" r="9" />
                <circle className="dtRing" cx="780" cy="100" r="9" />
                <circle className="dtRing" cx="910" cy="100" r="9" />
                <circle className="dtRing" cx="1060" cy="100" r="12" />
                <circle className="dt" cx="650" cy="100" r="9" />
                <circle className="dt" cx="780" cy="100" r="9" />
                <circle className="dt" cx="910" cy="100" r="9" />
                <circle className="dt" cx="1060" cy="100" r="12" />
              </svg>
            </div>

            <div className="cmp">
              <div>
                <h3 style={{ color: "#5b6b7a" }}>Sans parcours</h3>
                {PROBLEM_WITHOUT.map((item) => (
                  <div className="li n" key={item}>
                    <i>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </i>
                    {item}
                  </div>
                ))}
              </div>
              <div>
                <h3 style={{ color: "#006591" }}>Avec RoadmapAI</h3>
                {PROBLEM_WITH.map((item) => (
                  <div className="li y" key={item}>
                    <i>
                      <CheckIcon size={14} />
                    </i>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="sec" id="fonctionnalites">
          <div className="wrap">
            <div className="ct">
              <span className="eb">Fonctionnalités</span>
              <h2 className="h2">Tout ce qu’il faut pour apprendre et tenir le cap.</h2>
              <p className="lead">
                De l’idée au dernier jalon : générez, suivez, enrichissez et adaptez votre
                parcours, sans jamais repartir de zéro.
              </p>
            </div>

            <div
              className="sw"
              onMouseEnter={() => setIsShowcasePaused(true)}
              onMouseLeave={() => setIsShowcasePaused(false)}
              onFocus={() => setIsShowcasePaused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setIsShowcasePaused(false);
                }
              }}
            >
              <div className="swTabs" role="tablist" aria-label="Étapes du parcours RoadmapAI">
                {SHOWCASE_STEPS.map((step, idx) => {
                  const isActive = activeStep === idx;
                  return (
                    <button
                      key={step.id}
                      id={step.id}
                      type="button"
                      role="tab"
                      data-step={idx}
                      aria-selected={isActive}
                      aria-controls={step.panelId}
                      tabIndex={isActive ? 0 : -1}
                      className={`si${isActive ? " is-active" : ""}`}
                      onClick={() => setActiveStep(idx)}
                      onKeyDown={(e) => handleStepKeyDown(e, idx)}
                    >
                      <span className="sn">{step.num}</span>
                      <div>
                        <h3>{step.title}</h3>
                        <p>{step.description}</p>
                        <div className="tg">
                          {step.tags.map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      </div>
                      <span className="siProgress" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              <div className="sg">
                <div
                  id="panel-generate"
                  role="tabpanel"
                  aria-labelledby="step-generate"
                  aria-hidden={activeStep !== 0}
                  data-step={0}
                  className={`sc${activeStep === 0 ? " is-active" : ""}`}
                >
                  <p className="cap">Étape 1 · Générer</p>
                  <span className="lbl">Quel est votre objectif ?</span>
                  <div className="fld is-focused">
                    <span className="tyWrap">
                      <span className="tyText">Apprendre l’anglais en 3 mois</span>
                      <span className="tyCaret" aria-hidden="true" />
                    </span>
                  </div>
                  <span className="lbl" style={{ marginTop: 24 }}>
                    Domaine
                  </span>
                  <div>
                    <span className="ch">Technologie</span>
                    <span className="ch is-selected">Langues</span>
                    <span className="ch">Business</span>
                    <span className="ch">Création</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 28px" }}>
                    <span className="pl2">Niveau · débutant</span>
                    <span className="pl2">5 h par semaine</span>
                    <span className="pl2">Durée · 3 mois</span>
                  </div>
                  <span className="btn lg2 press" style={{ pointerEvents: "none" }}>
                    Générer ma roadmap <ArrowRightIcon size={18} />
                  </span>
                </div>

                <div
                  id="panel-track"
                  role="tabpanel"
                  aria-labelledby="step-track"
                  aria-hidden={activeStep !== 1}
                  data-step={1}
                  className={`sc${activeStep === 1 ? " is-active" : ""}`}
                >
                  <p className="cap">Étape 2 · Suivre</p>
                  <b
                    style={{
                      display: "block",
                      font: "800 20px/28px 'Plus Jakarta Sans', sans-serif",
                      marginBottom: 16,
                    }}
                  >
                    Poser les fondations
                  </b>
                  <div className="tk">
                    <span className="cbx">
                      <CheckIcon size={14} />
                    </span>
                    <span className="tt">Identifier les notions clés</span>
                  </div>
                  <div className="tk">
                    <span className="cbx">
                      <CheckIcon size={14} />
                    </span>
                    <span className="tt">Appliquer sur un premier exercice</span>
                  </div>
                  <div className="tk">
                    <span className="cbx">
                      <CheckIcon size={14} />
                    </span>
                    <span className="tt">Vérifier ce que vous avez retenu</span>
                  </div>
                  <div className="bar">
                    <i className="barFill" />
                  </div>
                  <div className="rise">
                    <span className="ms">
                      <SparkleIcon size={14} />
                      Chaque case cochée vous rapproche du but
                    </span>
                  </div>
                </div>

                <div
                  id="panel-resources"
                  role="tabpanel"
                  aria-labelledby="step-resources"
                  aria-hidden={activeStep !== 2}
                  data-step={2}
                  className={`sc${activeStep === 2 ? " is-active" : ""}`}
                >
                  <p className="cap">Étape 3 · Ressources</p>
                  <b
                    style={{
                      display: "block",
                      font: "800 20px/28px 'Plus Jakarta Sans', sans-serif",
                      marginBottom: 6,
                    }}
                  >
                    Ressources de l’étape
                  </b>
                  <p style={{ color: "#4d5d6c", fontSize: 14, marginBottom: 20 }}>
                    Articles et vidéos avec aperçu. Renouvelez-les en un clic.
                  </p>
                  <div style={{ position: "relative", height: 190 }}>
                    <div className="set sa1">
                      <div className="rt">
                        <div
                          className="th"
                          style={{
                            background: "linear-gradient(135deg,#eef4f8,#d9e7f1)",
                            color: "#006591",
                          }}
                        >
                          <ArticleIcon size={34} />
                        </div>
                        <b>Les bases expliquées simplement</b>
                      </div>
                      <div className="rt">
                        <div
                          className="th"
                          style={{
                            background: "linear-gradient(135deg,#0b1f33,#1b5a85)",
                            color: "#fff",
                          }}
                        >
                          <PlayCircleIcon size={34} />
                        </div>
                        <b>Guide pour débutants en vidéo</b>
                      </div>
                    </div>
                    <div className="set sb1">
                      <div className="rt">
                        <div
                          className="th"
                          style={{
                            background: "linear-gradient(135deg,#0b1f33,#1b5a85)",
                            color: "#fff",
                          }}
                        >
                          <PlayCircleIcon size={34} />
                        </div>
                        <b>Exercice guidé pas à pas</b>
                      </div>
                      <div className="rt">
                        <div
                          className="th"
                          style={{
                            background: "linear-gradient(135deg,#eef4f8,#d9e7f1)",
                            color: "#006591",
                          }}
                        >
                          <ArticleIcon size={34} />
                        </div>
                        <b>Les erreurs fréquentes à éviter</b>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 20 }}>
                    <span className="btn sm g" style={{ pointerEvents: "none" }}>
                      <RefreshIcon size={16} />
                      Régénérer les ressources
                    </span>
                    <span className="pl2 a">Nouvelles ressources</span>
                  </div>
                </div>

                <div
                  id="panel-adapt"
                  role="tabpanel"
                  aria-labelledby="step-adapt"
                  aria-hidden={activeStep !== 3}
                  data-step={3}
                  className={`sc${activeStep === 3 ? " is-active" : ""}`}
                >
                  <p className="cap">Étape 4 · Adapter</p>
                  <div className="ba">
                    <div className="o">
                      <span className="pl2">Étape 2</span>
                      <b
                        style={{
                          display: "block",
                          margin: "8px 0 2px",
                          font: "800 16px/22px 'Plus Jakarta Sans', sans-serif",
                        }}
                      >
                        Pratiquer 5 h par semaine
                      </b>
                      <small style={{ color: "#4d5d6c" }}>Rythme prévu au départ</small>
                    </div>
                    <div className="n">
                      <span className="pl2 a">Modifiée · Voir l’historique</span>
                      <b
                        style={{
                          display: "block",
                          margin: "8px 0 2px",
                          font: "800 16px/22px 'Plus Jakarta Sans', sans-serif",
                        }}
                      >
                        Pratiquer 1 h par semaine
                      </b>
                      <small style={{ color: "#4d5d6c" }}>
                        Étapes ajustées à votre disponibilité
                      </small>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    <span className="btn lg2" style={{ pointerEvents: "none" }}>
                      Adapter la suite <SparkleIcon size={18} />
                    </span>
                    <span className="btn lg2 g" style={{ pointerEvents: "none" }}>
                      <UndoIcon size={17} />
                      Annuler
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec w">
          <div className="wrap">
            <div className="ct">
              <span className="eb">Ce que vous gagnez</span>
              <h2 className="h2">Moins d’hésitation, plus d’avancée.</h2>
            </div>

            <div className="bn">
              <div>
                <span className="bi" style={{ background: "#0ea5e9" }}>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
                  </svg>
                </span>
                <h3>Du temps</h3>
                <p>
                  Fini les heures passées à chercher par où commencer ou à configurer un outil :
                  votre roadmap est prête en quelques instants.
                </p>
              </div>
              <div>
                <span className="bi" style={{ background: "#10b981" }}>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
                  </svg>
                </span>
                <h3>De la clarté</h3>
                <p>
                  Un parcours ordonné, des étapes précises et des sous-tâches concrètes. Vous savez
                  toujours quoi faire ensuite.
                </p>
              </div>
              <div>
                <span className="bi" style={{ background: "#f59e0b" }}>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z" />
                  </svg>
                </span>
                <h3>De la motivation</h3>
                <p>
                  Progression visible, cases à cocher, messages d’encouragement : chaque pas compte
                  et se voit.
                </p>
              </div>
              <div>
                <span className="bi" style={{ background: "#7c5cfc" }}>
                  <HistoryIcon size={24} />
                </span>
                <h3>De la liberté</h3>
                <p>
                  Votre rythme change ? Adaptez la suite sans repartir de zéro, et gardez
                  l’historique de vos versions.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="sec" id="fonctionnement">
          <div className="wrap">
            <div className="ct">
              <span className="eb">Comment ça marche</span>
              <h2 className="h2">Trois étapes, aucune configuration.</h2>
            </div>

            <div className="hw">
              <span className="hwLine" aria-hidden="true" />
              <div className="hwStep">
                <div className="hn">1</div>
                <h3>Décrivez votre objectif</h3>
                <p>
                  Domaine, niveau, temps disponible par semaine et durée visée. Quelques mots
                  suffisent.
                </p>
              </div>
              <div className="hwStep">
                <div className="hn">2</div>
                <h3>Recevez votre roadmap</h3>
                <p>
                  Des étapes, des sous-tâches et des ressources choisies pour votre profil, prêtes à
                  suivre.
                </p>
              </div>
              <div className="hwStep">
                <div className="hn">3</div>
                <h3>Avancez et adaptez</h3>
                <p>
                  Cochez, suivez votre progression, régénérez les ressources et ajustez la suite
                  quand il le faut.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="sec w">
          <div className="wrap">
            <div className="ct">
              <span className="eb">Inclus dans la plateforme</span>
              <h2 className="h2">Chaque détail est pensé pour avancer.</h2>
            </div>

            <div className="inc">
              <div>
                <span className="ic">
                  <SparkleIcon size={22} />
                </span>
                <h3>Génération sur mesure</h3>
                <p>Domaine, niveau, temps disponible et durée visée.</p>
              </div>
              <div>
                <span className="ic">
                  <ChecklistIcon size={22} />
                </span>
                <h3>Sous-tâches cochables</h3>
                <p>Chaque case cochée fait progresser l’étape.</p>
              </div>
              <div>
                <span className="ic">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z" />
                  </svg>
                </span>
                <h3>Ressources avec aperçu</h3>
                <p>Articles et vidéos, aperçu intégré et favoris.</p>
              </div>
              <div>
                <span className="ic">
                  <RefreshIcon size={22} />
                </span>
                <h3>Régénération des ressources</h3>
                <p>Renouvelez les ressources d’une étape, avec une consigne si vous le souhaitez.</p>
              </div>
              <div>
                <span className="ic">
                  <UndoIcon size={22} />
                </span>
                <h3>Adapter la suite</h3>
                <p>Ajustez les étapes restantes selon votre rythme.</p>
              </div>
              <div>
                <span className="ic">
                  <HistoryIcon size={22} />
                </span>
                <h3>Historique des versions</h3>
                <p>Retrouvez les anciennes versions de vos étapes.</p>
              </div>
              <div>
                <span className="ic">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2" />
                  </svg>
                </span>
                <h3>Annulation en un clic</h3>
                <p>Revenez sur la dernière adaptation si elle ne vous convient pas.</p>
              </div>
              <div>
                <span className="ic">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 5h16v4H4zM6 9v10h12V9M10 13h4" />
                  </svg>
                </span>
                <h3>Archivage et export</h3>
                <p>Rangez vos roadmaps terminées et exportez-les.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="sec" id="tarifs">
          <div className="wrap pr">
            <div>
              <span className="eb">Tarifs</span>
              <h2 className="h2" style={{ marginTop: 18 }}>
                Un plan simple pour démarrer.
              </h2>
              <p className="lead">
                Commencez avec un plan clair : trois roadmaps complètes et dix adaptations pour
                ajuster votre parcours en route.
              </p>
              <div className="nt">
                <div>
                  <i>
                    <SparkleIcon size={14} />
                  </i>
                  <span>
                    <b>Une génération</b> = une nouvelle roadmap créée à partir de votre objectif.
                  </span>
                </div>
                <div>
                  <i>
                    <UndoIcon size={14} />
                  </i>
                  <span>
                    <b>Une adaptation</b> = un ajustement des étapes restantes de votre parcours.
                  </span>
                </div>
                <div>
                  <i>
                    <RefreshIcon size={14} />
                  </i>
                  <span>
                    <b>La régénération des ressources</b> renouvelle les contenus d’une étape.
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="pc">
                <div className="pi">
                  <span className="eb">Plan de départ</span>
                  <p style={{ marginTop: 14, color: "#4d5d6c", fontWeight: 600 }}>
                    Inclus à l’inscription
                  </p>
                  <div className="pn">
                    <div>
                      <span className="cnt" data-target="3">
                        3
                      </span>
                      <small>générations de roadmap</small>
                    </div>
                    <div>
                      <span className="cnt" data-target="10">
                        10
                      </span>
                      <small>adaptations de la suite</small>
                    </div>
                  </div>
                  <div className="pk">
                    <div>
                      <i>
                        <CheckIcon size={13} />
                      </i>
                      Régénération des ressources
                    </div>
                    <div>
                      <i>
                        <CheckIcon size={13} />
                      </i>
                      Sous-tâches, progression et encouragements
                    </div>
                    <div>
                      <i>
                        <CheckIcon size={13} />
                      </i>
                      Ressources avec aperçu et favoris
                    </div>
                    <div>
                      <i>
                        <CheckIcon size={13} />
                      </i>
                      Historique et annulation de la dernière adaptation
                    </div>
                    <div>
                      <i>
                        <CheckIcon size={13} />
                      </i>
                      Archivage et export de vos roadmaps
                    </div>
                  </div>
                  <Link to="/register" className="btn lg2" style={{ width: "100%" }}>
                    Commencer maintenant <ArrowRightIcon size={18} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec w" id="faq">
          <div className="wrap">
            <div className="ct">
              <span className="eb">Questions fréquentes</span>
              <h2 className="h2">Tout ce qu’on nous demande.</h2>
            </div>

            <div className="fq">
              {FAQ_ITEMS.map((item) => (
                <details key={item.question}>
                  <summary>
                    {item.question}
                    <i>
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </i>
                  </summary>
                  <div className="fqBody">
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div style={{ paddingTop: 24 }}>
          <section className="cta">
            <span
              className="orb"
              style={{ width: 380, height: 380, background: "#0ea5e9", left: -80, top: -120 }}
            />
            <span
              className="orb"
              style={{ width: 340, height: 340, background: "#10b981", right: -60, bottom: -140 }}
            />
            <div className="in">
              <h2>Votre prochain objectif mérite un vrai plan.</h2>
              <p>Décrivez-le en une phrase. RoadmapAI construit le parcours, vous avancez.</p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link to="/register" className="btn lg2 w">
                  Créer ma première roadmap <ArrowRightIcon size={18} />
                </Link>
                <a
                  href="#fonctionnalites"
                  className="btn lg2 g"
                  onClick={(e) => handleAnchorClick(e, "fonctionnalites")}
                >
                  Revoir les fonctionnalités
                </a>
              </div>
            </div>
          </section>
        </div>

        <footer className="ft" id="legal">
          <div className="wrap">
            <div className="fg">
              <div>
                <a href="#top" className="logo" onClick={(e) => handleAnchorClick(e, "top")}>
                  <BrandMark />
                  RoadmapAI
                </a>
                <p>
                  Des roadmaps d’apprentissage sur mesure, générées par IA, pour apprendre sans se
                  perdre.
                </p>
                <Link to="/register" className="btn sm">
                  Commencer <ArrowRightIcon size={16} />
                </Link>
              </div>
              <div>
                <h4>Produit</h4>
                <a
                  href="#fonctionnalites"
                  className="l"
                  onClick={(e) => handleAnchorClick(e, "fonctionnalites")}
                >
                  Fonctionnalités
                </a>
                <a
                  href="#fonctionnement"
                  className="l"
                  onClick={(e) => handleAnchorClick(e, "fonctionnement")}
                >
                  Comment ça marche
                </a>
                <a href="#tarifs" className="l" onClick={(e) => handleAnchorClick(e, "tarifs")}>
                  Tarifs
                </a>
                <a href="#faq" className="l" onClick={(e) => handleAnchorClick(e, "faq")}>
                  Questions fréquentes
                </a>
              </div>
              <div>
                <h4>Aide</h4>
                <a href="#faq" className="l" onClick={(e) => handleAnchorClick(e, "faq")}>
                  Centre d’aide
                </a>
                <a href="#faq" className="l" onClick={(e) => handleAnchorClick(e, "faq")}>
                  Support &amp; Aide
                </a>
                <Link to="/login" className="l">
                  Se connecter
                </Link>
                <Link to="/register" className="l">
                  Créer un compte
                </Link>
              </div>
              <div>
                <h4>Légal</h4>
                <a href="#legal" className="l" onClick={(e) => handleAnchorClick(e, "legal")}>
                  Mentions légales
                </a>
                <a href="#legal" className="l" onClick={(e) => handleAnchorClick(e, "legal")}>
                  Politique de confidentialité
                </a>
              </div>
            </div>
            <div className="fb2">
              <span>© 2026 RoadmapAI. Tous droits réservés.</span>
              <span>Fait pour apprendre sans se perdre.</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
