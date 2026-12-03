import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

interface UseHomeScrollAnimationsOptions {
  pageRef: RefObject<HTMLDivElement | null>;
  onShowcaseVisibilityChange: (visible: boolean) => void;
}

interface UseShowcaseStepAnimationOptions {
  pageRef: RefObject<HTMLDivElement | null>;
  activeStep: number;
  isPaused: boolean;
  isVisible: boolean;
  onAdvanceStep: () => void;
}

const SHOWCASE_STEP_DURATION = 8.5;

const PROMPT_SCENARIOS = [
  { text: "Lancer un projet web en 3 mois", chipIndex: 0 },
  { text: "Parler anglais couramment", chipIndex: 1 },
  { text: "Structurer mon activité freelance", chipIndex: 2 },
] as const;

export function useHomeScrollAnimations({
  pageRef,
  onShowcaseVisibilityChange,
}: UseHomeScrollAnimationsOptions) {
  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) return;

    let disposed = false;
    let revertAll: (() => void) | undefined;
    const cleanups: Array<() => void> = [];

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([gsapModule, triggerModule]) => {
        if (disposed) return;

        const { gsap } = gsapModule;
        const { ScrollTrigger } = triggerModule;
        gsap.registerPlugin(ScrollTrigger);

        const mm = gsap.matchMedia();

        // Accessibilité : mouvement réduit — pas de déplacements amples ni boucles continues,
        // mais la barre de navigation et les accordéons FAQ restent fluides.
        mm.add("(prefers-reduced-motion: reduce)", () => {
          onShowcaseVisibilityChange(false);

          const nav = page.querySelector<HTMLElement>(".nav");
          if (nav) {
            ScrollTrigger.create({
              trigger: page,
              start: "top -36px",
              onEnter: () => nav.classList.add("is-scrolled"),
              onLeaveBack: () => nav.classList.remove("is-scrolled"),
            });
          }

          const faqDetails = gsap.utils.toArray<HTMLDetailsElement>(".fq details", page);
          faqDetails.forEach((details) => {
            const summary = details.querySelector<HTMLElement>("summary");
            const body = details.querySelector<HTMLElement>(".fqBody");
            if (!summary || !body) return;

            const handleSummaryClick = (event: MouseEvent) => {
              event.preventDefault();
              if (details.open) {
                gsap.to(body, {
                  autoAlpha: 0,
                  duration: 0.12,
                  onComplete: () => {
                    details.open = false;
                    gsap.set(body, { clearProps: "opacity,visibility" });
                  },
                });
              } else {
                details.open = true;
                gsap.fromTo(
                  body,
                  { autoAlpha: 0 },
                  { autoAlpha: 1, duration: 0.14, clearProps: "opacity,visibility" },
                );
              }
            };

            summary.addEventListener("click", handleSummaryClick);
            cleanups.push(() => summary.removeEventListener("click", handleSummaryClick));
          });
        });

        // Expérience complète avec chorégraphie GSAP et contrôle hors-écran
        mm.add("(prefers-reduced-motion: no-preference)", () => {
          const ambientTimelines: gsap.core.Animation[] = [];

          interface RevealEntry {
            el: Element;
            enterRatio: number;
            exitCenterRatio: number;
            shown: boolean;
            show: (instant: boolean) => void;
            hide: () => void;
          }

          const revealEntries: RevealEntry[] = [];

          const registerCustomReveal = (
            triggerEl: Element,
            {
              enterRatio = 0.94,
              exitCenterRatio = 0.78,
              show,
              hide,
            }: {
              enterRatio?: number;
              exitCenterRatio?: number;
              show: (instant: boolean) => void;
              hide: () => void;
            },
          ) => {
            revealEntries.push({
              el: triggerEl,
              enterRatio,
              exitCenterRatio,
              shown: false,
              show,
              hide,
            });
          };

          const registerGroupReveal = (
            triggerEl: Element,
            targets: gsap.TweenTarget,
            {
              fromY = 22,
              fromX = 0,
              fromScale = 1,
              enterDuration = 0.82,
              enterStagger = 0.08,
              exitDuration = 0.94,
              exitY = 22,
              enterRatio = 0.94,
              exitCenterRatio = 0.78,
            }: {
              fromY?: number;
              fromX?: number;
              fromScale?: number;
              enterDuration?: number;
              enterStagger?: number;
              exitDuration?: number;
              exitY?: number;
              enterRatio?: number;
              exitCenterRatio?: number;
            } = {},
          ) => {
            gsap.set(targets, { autoAlpha: 0, x: fromX, y: fromY, scale: fromScale });
            registerCustomReveal(triggerEl, {
              enterRatio,
              exitCenterRatio,
              show: (instant) => {
                gsap.killTweensOf(targets);
                if (instant) {
                  gsap.set(targets, { autoAlpha: 1, x: 0, y: 0, scale: 1 });
                } else {
                  gsap.to(targets, {
                    autoAlpha: 1,
                    x: 0,
                    y: 0,
                    scale: 1,
                    duration: enterDuration,
                    stagger: enterStagger,
                    ease: "power3.out",
                  });
                }
              },
              hide: () => {
                gsap.killTweensOf(targets);
                gsap.to(targets, {
                  autoAlpha: 0,
                  y: exitY,
                  duration: exitDuration,
                  stagger: enterStagger * 0.45,
                  ease: "power2.out",
                });
              },
            });
          };

          let lastScrollY = window.scrollY;

          const evaluateReveals = (initial = false) => {
            const currentY = window.scrollY;
            const scrollingDown = initial || currentY >= lastScrollY;
            const scrollingUp = !initial && currentY < lastScrollY;
            lastScrollY = currentY;

            const vh = window.innerHeight || 800;

            for (const entry of revealEntries) {
              const rect = entry.el.getBoundingClientRect();
              const centerY = rect.top + rect.height * 0.5;

              if (initial) {
                if (rect.top <= vh * entry.enterRatio) {
                  entry.shown = true;
                  entry.show(true);
                }
                continue;
              }

              if (scrollingDown) {
                if (!entry.shown) {
                  if (rect.bottom <= vh * 0.12) {
                    entry.shown = true;
                    entry.show(true);
                  } else if (rect.top <= vh * entry.enterRatio) {
                    entry.shown = true;
                    entry.show(false);
                  }
                }
              } else if (scrollingUp) {
                if (!entry.shown) {
                  // Tout élément revenant par le haut doit être visible immédiatement sans animation
                  if (centerY < vh * entry.exitCenterRatio) {
                    entry.shown = true;
                    entry.show(true);
                  }
                } else if (rect.top > 0 && centerY >= vh * entry.exitCenterRatio) {
                  // Déclenchement immédiat en plein scroll dès que le milieu de l'élément approche le bas
                  entry.shown = false;
                  entry.hide();
                }
              }
            }
          };

          const onScrollReveal = () => {
            evaluateReveals(false);
          };

          window.addEventListener("scroll", onScrollReveal, { passive: true });
          window.addEventListener("resize", onScrollReveal, { passive: true });
          cleanups.push(() => {
            window.removeEventListener("scroll", onScrollReveal);
            window.removeEventListener("resize", onScrollReveal);
          });

          const nav = page.querySelector<HTMLElement>(".nav");
          if (nav) {
            ScrollTrigger.create({
              trigger: page,
              start: "top -36px",
              onEnter: () => nav.classList.add("is-scrolled"),
              onLeaveBack: () => nav.classList.remove("is-scrolled"),
            });

            if (window.scrollY < 40) {
              gsap.from(nav, {
                y: -12,
                autoAlpha: 0,
                duration: 0.75,
                ease: "power3.out",
                clearProps: "opacity,visibility,transform",
              });
            }
          }

          // 1. Hero — entrée typographique chorégraphiée + arcs + badges flottants
          const hero = page.querySelector<HTMLElement>(".hero");
          if (hero) {
            const badge = hero.querySelector<HTMLElement>(".badge");
            const badgeSheen = hero.querySelector<HTMLElement>(".badgeSheen");
            const words = gsap.utils.toArray<HTMLElement>(".w1", hero);
            const lead = hero.querySelector<HTMLElement>(".lead");
            const ctaRow = hero.querySelector<HTMLElement>(".hc");
            const trustItems = gsap.utils.toArray<HTMLElement>(".ht span", hero);
            const arcPaths = gsap.utils.toArray<SVGPathElement>(".arcs path", hero);
            const floatBadges = gsap.utils.toArray<HTMLElement>(".fb", hero);
            const heroOrbs = gsap.utils.toArray<HTMLElement>(":scope > .orb", hero);

            const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });

            if (badge) {
              heroTl.from(badge, {
                y: 14,
                scale: 0.96,
                autoAlpha: 0,
                duration: 0.7,
                clearProps: "opacity,visibility,transform",
              });
            }

            if (words.length) {
              heroTl.from(
                words,
                {
                  y: 22,
                  autoAlpha: 0,
                  filter: "blur(8px)",
                  duration: 0.85,
                  stagger: 0.065,
                  ease: "power3.out",
                  clearProps: "opacity,visibility,transform,filter",
                },
                badge ? "-=0.42" : 0,
              );
            }

            if (lead) {
              heroTl.from(
                lead,
                {
                  y: 18,
                  autoAlpha: 0,
                  duration: 0.8,
                  clearProps: "opacity,visibility,transform",
                },
                "-=0.55",
              );
            }

            if (ctaRow) {
              heroTl.from(
                ctaRow,
                {
                  y: 16,
                  autoAlpha: 0,
                  duration: 0.72,
                  clearProps: "opacity,visibility,transform",
                },
                "-=0.5",
              );
            }

            if (trustItems.length) {
              heroTl.from(
                trustItems,
                {
                  y: 12,
                  autoAlpha: 0,
                  duration: 0.62,
                  stagger: 0.09,
                  ease: "power2.out",
                  clearProps: "opacity,visibility,transform",
                },
                "-=0.45",
              );
            }

            if (arcPaths.length) {
              heroTl.from(
                arcPaths,
                {
                  clipPath: "inset(0 0 100% 0)",
                  autoAlpha: 0,
                  duration: 1.45,
                  ease: "power2.out",
                  clearProps: "clipPath,opacity,visibility",
                },
                0.3,
              );
            }

            if (floatBadges.length) {
              heroTl.from(
                floatBadges,
                {
                  scale: 0.75,
                  autoAlpha: 0,
                  duration: 0.8,
                  stagger: 0.085,
                  ease: "back.out(1.4)",
                  clearProps: "opacity,visibility,transform",
                },
                0.38,
              );
            }

            // Boucles ambiantes du hero — mises en pause automatiquement hors-écran
            const heroAmbient = gsap.timeline({ paused: true });

            if (heroOrbs.length) {
              heroOrbs.forEach((orb, idx) => {
                heroAmbient.to(
                  orb,
                  {
                    x: idx % 2 === 0 ? 42 : -36,
                    y: idx % 2 === 0 ? -24 : 26,
                    scale: 1.07,
                    duration: 16 + idx * 4,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut",
                  },
                  0,
                );
              });
            }

            if (arcPaths.length) {
              heroAmbient.to(
                arcPaths,
                {
                  strokeDashoffset: -24,
                  duration: 4.2,
                  repeat: -1,
                  ease: "none",
                },
                0,
              );
            }

            if (floatBadges.length) {
              floatBadges.forEach((fb, idx) => {
                heroAmbient.to(
                  fb,
                  {
                    y: idx % 2 === 0 ? -11 : 10,
                    rotation: idx % 2 === 0 ? 2 : -2,
                    duration: 4.5 + (idx % 3) * 0.8,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut",
                  },
                  idx * 0.45,
                );
              });
            }

            if (badgeSheen) {
              heroAmbient.fromTo(
                badgeSheen,
                { xPercent: -130 },
                {
                  xPercent: 140,
                  duration: 1.4,
                  ease: "power2.inOut",
                  repeat: -1,
                  repeatDelay: 6,
                },
                0.8,
              );
            }

            ambientTimelines.push(heroAmbient);

            ScrollTrigger.create({
              trigger: hero,
              start: "top bottom",
              end: "bottom top",
              onEnter: () => heroAmbient.play(),
              onEnterBack: () => heroAmbient.play(),
              onLeave: () => heroAmbient.pause(),
              onLeaveBack: () => heroAmbient.pause(),
            });
          }

          // 2. Stage & maquette produit (scrub 3D desktop + parallax pointeur + progression vivante)
          const stage = page.querySelector<HTMLElement>(".stage");
          if (stage) {
            const dev = stage.querySelector<HTMLElement>(".dev");
            const chips = gsap.utils.toArray<HTMLElement>(".fc", stage);
            const pbFill = stage.querySelector<HTMLElement>(".pbFill");
            const ring = stage.querySelector<SVGCircleElement>(".ring");
            const activeRow = stage.querySelector<HTMLElement>(".rw.cur");

            const isDesktop = window.matchMedia("(min-width: 961px)").matches;

            if (dev && isDesktop) {
              gsap.fromTo(
                dev,
                {
                  rotateX: 8,
                  scale: 0.96,
                  y: 18,
                  transformPerspective: 1600,
                },
                {
                  rotateX: 0,
                  scale: 1,
                  y: 0,
                  ease: "none",
                  scrollTrigger: {
                    trigger: stage,
                    start: "top 92%",
                    end: "top 40%",
                    scrub: 0.45,
                  },
                },
              );
            } else if (dev) {
              registerGroupReveal(stage, dev, {
                fromY: 22,
                enterDuration: 0.8,
                exitDuration: 0.9,
                enterRatio: 0.95,
                exitCenterRatio: 0.78,
              });
            }

            if (chips.length) {
              registerGroupReveal(stage, chips, {
                fromY: 20,
                fromScale: 0.93,
                enterDuration: 0.8,
                enterStagger: 0.1,
                exitDuration: 0.9,
                enterRatio: 0.94,
                exitCenterRatio: 0.78,
              });

              if (isDesktop) {
                chips.forEach((chip, idx) => {
                  gsap.to(chip, {
                    y: idx === 1 ? -22 : idx === 0 ? -14 : -10,
                    ease: "none",
                    scrollTrigger: {
                      trigger: stage,
                      start: "top bottom",
                      end: "bottom top",
                      scrub: 1.1,
                    },
                  });
                });

                // Parallax subtil au survol sur desktop avec pointeur fin
                if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
                  const chipSetters = chips.map((chip, idx) => ({
                    xTo: gsap.quickTo(chip, "x", { duration: 0.85, ease: "power3.out" }),
                    factor: (idx % 2 === 0 ? 1 : -1) * (10 + idx * 3),
                  }));

                  const handleStageMove = (event: MouseEvent) => {
                    const rect = stage.getBoundingClientRect();
                    if (!rect.width) return;
                    const nx = (event.clientX - rect.left) / rect.width - 0.5;
                    chipSetters.forEach(({ xTo, factor }) => xTo(nx * factor));
                  };

                  const handleStageLeave = () => {
                    chipSetters.forEach(({ xTo }) => xTo(0));
                  };

                  stage.addEventListener("mousemove", handleStageMove);
                  stage.addEventListener("mouseleave", handleStageLeave);
                  cleanups.push(() => {
                    stage.removeEventListener("mousemove", handleStageMove);
                    stage.removeEventListener("mouseleave", handleStageLeave);
                  });
                }
              }
            }

            // Progression réaliste à l'intérieur de la maquette (pausée hors-écran)
            const mockupAmbient = gsap.timeline({
              paused: true,
              repeat: -1,
              yoyo: true,
              repeatDelay: 3,
            });

            if (pbFill) {
              mockupAmbient.fromTo(
                pbFill,
                { scaleX: 0.42 },
                { scaleX: 0.72, duration: 3.4, ease: "power2.inOut" },
                0,
              );
            }

            if (ring) {
              mockupAmbient.fromTo(
                ring,
                { strokeDashoffset: 84 },
                { strokeDashoffset: 40, duration: 3.4, ease: "power2.inOut" },
                0,
              );
            }

            if (activeRow) {
              const rowPulse = gsap.to(activeRow, {
                boxShadow: "0 0 0 7px rgba(14, 165, 233, 0.14)",
                duration: 2.2,
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
                paused: true,
              });
              ambientTimelines.push(rowPulse);

              ScrollTrigger.create({
                trigger: stage,
                start: "top bottom",
                end: "bottom top",
                onEnter: () => rowPulse.play(),
                onEnterBack: () => rowPulse.play(),
                onLeave: () => rowPulse.pause(),
                onLeaveBack: () => rowPulse.pause(),
              });
            }

            ambientTimelines.push(mockupAmbient);

            ScrollTrigger.create({
              trigger: stage,
              start: "top bottom",
              end: "bottom top",
              onEnter: () => mockupAmbient.play(),
              onEnterBack: () => mockupAmbient.play(),
              onLeave: () => mockupAmbient.pause(),
              onLeaveBack: () => mockupAmbient.pause(),
            });
          }

          // 3. Marquee fluide avec décélération au survol et pause hors-écran
          const mq = page.querySelector<HTMLElement>(".mq");
          const mqTrack = mq?.querySelector<HTMLElement>(".mt");
          if (mq && mqTrack) {
            const mqTween = gsap.to(mqTrack, {
              xPercent: -50,
              duration: 58,
              ease: "none",
              repeat: -1,
              paused: true,
            });

            ambientTimelines.push(mqTween);

            ScrollTrigger.create({
              trigger: mq,
              start: "top bottom",
              end: "bottom top",
              onEnter: () => mqTween.play(),
              onEnterBack: () => mqTween.play(),
              onLeave: () => mqTween.pause(),
              onLeaveBack: () => mqTween.pause(),
            });

            const slowDown = () => {
              gsap.to(mqTween, { timeScale: 0.14, duration: 0.45, ease: "power2.out" });
            };
            const resumeSpeed = () => {
              gsap.to(mqTween, { timeScale: 1, duration: 0.55, ease: "power2.out" });
            };

            mq.addEventListener("mouseenter", slowDown);
            mq.addEventListener("mouseleave", resumeSpeed);
            cleanups.push(() => {
              mq.removeEventListener("mouseenter", slowDown);
              mq.removeEventListener("mouseleave", resumeSpeed);
            });
          }

          // 4. Section #probleme — tracé gauche -> droite (et droite -> gauche au retrait vers le bas) + colonnes
          const problemSection = page.querySelector<HTMLElement>("#probleme");
          if (problemSection) {
            const ct = problemSection.querySelector<HTMLElement>(".ct");
            if (ct) {
              registerGroupReveal(ct, ct, { enterDuration: 0.84, exitDuration: 0.94 });
            }

            const pv = problemSection.querySelector<SVGSVGElement>(".pv");
            if (pv) {
              const gPath = pv.querySelector<SVGPathElement>(".g");
              const bPath = pv.querySelector<SVGPathElement>(".b");
              const dots = gsap.utils.toArray<SVGCircleElement>(".dt", pv);
              const dotRings = gsap.utils.toArray<SVGCircleElement>(".dtRing", pv);

              const pvAmbient = dotRings.length
                ? gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.1 })
                : null;

              let isPvOnScreen = false;
              let isPvDrawn = false;

              const syncPvAmbient = () => {
                if (!pvAmbient) return;
                if (isPvOnScreen && isPvDrawn) {
                  if (pvAmbient.paused()) pvAmbient.play();
                } else if (!pvAmbient.paused()) {
                  pvAmbient.pause(0);
                  gsap.set(dotRings, { autoAlpha: 0, scale: 1 });
                }
              };

              if (pvAmbient) {
                gsap.set(dotRings, { transformOrigin: "50% 50%" });
                pvAmbient.fromTo(
                  dotRings,
                  { scale: 1, autoAlpha: 0.55 },
                  {
                    scale: 2.25,
                    autoAlpha: 0,
                    duration: 1.5,
                    stagger: 0.3,
                    transformOrigin: "50% 50%",
                    ease: "power2.out",
                  },
                );
                pvAmbient.timeScale(0.65);
                ambientTimelines.push(pvAmbient);

                ScrollTrigger.create({
                  trigger: pv,
                  start: "top bottom",
                  end: "bottom top",
                  onEnter: () => {
                    isPvOnScreen = true;
                    syncPvAmbient();
                  },
                  onEnterBack: () => {
                    isPvOnScreen = true;
                    syncPvAmbient();
                  },
                  onLeave: () => {
                    isPvOnScreen = false;
                    syncPvAmbient();
                  },
                  onLeaveBack: () => {
                    isPvOnScreen = false;
                    syncPvAmbient();
                  },
                });
              }

              const gLen = gPath ? gPath.getTotalLength() : 0;
              const bLen = bPath ? bPath.getTotalLength() : 0;

              if (gPath) gsap.set(gPath, { strokeDasharray: gLen, strokeDashoffset: gLen });
              if (bPath) gsap.set(bPath, { strokeDasharray: bLen, strokeDashoffset: bLen });
              if (dots.length) gsap.set(dots, { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%" });

              let pvAnim: gsap.core.Timeline | null = null;

              registerCustomReveal(pv, {
                enterRatio: 0.93,
                exitCenterRatio: 0.78,
                show: (instant) => {
                  pvAnim?.kill();
                  if (instant) {
                    if (gPath) gsap.set(gPath, { strokeDashoffset: 0 });
                    if (bPath) gsap.set(bPath, { strokeDashoffset: 0 });
                    if (dots.length) gsap.set(dots, { scale: 1, autoAlpha: 1 });
                    isPvDrawn = true;
                    syncPvAmbient();
                    return;
                  }

                  const tl = gsap.timeline({
                    onComplete: () => {
                      isPvDrawn = true;
                      syncPvAmbient();
                    },
                  });

                  if (gPath) {
                    tl.to(gPath, { strokeDashoffset: 0, duration: 0.65, ease: "power2.inOut" }, 0);
                  }
                  if (bPath) {
                    tl.to(bPath, { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, 0.56);
                  }
                  if (dots.length) {
                    const dotTimings = [0.7, 0.84, 0.98, 1.12];
                    dots.forEach((dot, idx) => {
                      tl.to(
                        dot,
                        {
                          scale: 1,
                          autoAlpha: 1,
                          duration: 0.34,
                          transformOrigin: "50% 50%",
                          ease: "back.out(1.7)",
                        },
                        dotTimings[idx] ?? 0.7 + idx * 0.14,
                      );
                    });
                  }
                  tl.timeScale(0.65);
                  pvAnim = tl;
                },
                hide: () => {
                  pvAnim?.kill();
                  isPvDrawn = false;
                  syncPvAmbient();

                  const tl = gsap.timeline();
                  if (dots.length) {
                    tl.to(
                      [...dots].reverse(),
                      {
                        scale: 0,
                        autoAlpha: 0,
                        duration: 0.28,
                        stagger: 0.08,
                        transformOrigin: "50% 50%",
                        ease: "power2.out",
                      },
                      0,
                    );
                  }
                  if (bPath) {
                    tl.to(bPath, { strokeDashoffset: bLen, duration: 0.55, ease: "power2.out" }, 0);
                  }
                  if (gPath) {
                    tl.to(
                      gPath,
                      { strokeDashoffset: gLen, duration: 0.62, ease: "power2.out" },
                      0.42,
                    );
                  }
                  tl.timeScale(0.65);
                  pvAnim = tl;
                },
              });
            }

            const cmp = problemSection.querySelector<HTMLElement>(".cmp");
            if (cmp) {
              const badItems = gsap.utils.toArray<HTMLElement>(".li.n", cmp);
              const goodItems = gsap.utils.toArray<HTMLElement>(".li.y", cmp);
              const goodIcons = gsap.utils.toArray<HTMLElement>(".li.y i", cmp);

              gsap.set(badItems, { x: -16, autoAlpha: 0 });
              gsap.set(goodItems, { x: 16, autoAlpha: 0 });
              gsap.set(goodIcons, { scale: 0.65 });

              let cmpAnim: gsap.core.Timeline | null = null;
              registerCustomReveal(cmp, {
                enterRatio: 0.94,
                exitCenterRatio: 0.78,
                show: (instant) => {
                  cmpAnim?.kill();
                  if (instant) {
                    gsap.set(badItems, { x: 0, y: 0, autoAlpha: 1 });
                    gsap.set(goodItems, { x: 0, y: 0, autoAlpha: 1 });
                    gsap.set(goodIcons, { scale: 1 });
                    return;
                  }
                  const tl = gsap.timeline();
                  tl.to(badItems, {
                    x: 0,
                    y: 0,
                    autoAlpha: 1,
                    duration: 0.72,
                    stagger: 0.075,
                    ease: "power3.out",
                  })
                    .to(
                      goodItems,
                      {
                        x: 0,
                        y: 0,
                        autoAlpha: 1,
                        duration: 0.76,
                        stagger: 0.08,
                        ease: "power3.out",
                      },
                      0.1,
                    )
                    .to(
                      goodIcons,
                      { scale: 1, duration: 0.55, stagger: 0.08, ease: "back.out(1.6)" },
                      0.18,
                    );
                  cmpAnim = tl;
                },
                hide: () => {
                  cmpAnim?.kill();
                  const allRows = [...badItems, ...goodItems];
                  const tl = gsap.timeline();
                  tl.to(allRows, {
                    autoAlpha: 0,
                    y: 22,
                    duration: 0.92,
                    stagger: 0.03,
                    ease: "power2.out",
                  });
                  cmpAnim = tl;
                },
              });
            }
          }

          // 5. Section #fonctionnalites — visibilité pour lecture auto + apparition directionnelle
          const showcaseSection = page.querySelector<HTMLElement>("#fonctionnalites");
          if (showcaseSection) {
            const ct = showcaseSection.querySelector<HTMLElement>(".ct");
            const sw = showcaseSection.querySelector<HTMLElement>(".sw");

            if (ct) {
              registerGroupReveal(ct, ct, { enterDuration: 0.84, exitDuration: 0.94 });
            }

            if (sw) {
              registerGroupReveal(sw, sw, { enterDuration: 0.9, exitDuration: 0.98 });

              ScrollTrigger.create({
                trigger: sw,
                start: "top 92%",
                end: "bottom 8%",
                onEnter: () => onShowcaseVisibilityChange(true),
                onEnterBack: () => onShowcaseVisibilityChange(true),
                onLeave: () => onShowcaseVisibilityChange(false),
                onLeaveBack: () => onShowcaseVisibilityChange(false),
              });
            }
          }

          // 6. Bénéfices (.bn) — cascade architecturale gauche -> droite
          const benefitsGrid = page.querySelector<HTMLElement>(".bn");
          if (benefitsGrid) {
            const benefitSection = benefitsGrid.closest("section");
            const ct = benefitSection?.querySelector<HTMLElement>(".ct");
            if (ct) {
              registerGroupReveal(ct, ct, { enterDuration: 0.82, exitDuration: 0.92 });
            }

            const cards = gsap.utils.toArray<HTMLElement>(":scope > div", benefitsGrid);
            const icons = gsap.utils.toArray<HTMLElement>(".bi", benefitsGrid);

            gsap.set(cards, { y: 22, autoAlpha: 0 });
            gsap.set(icons, { scale: 0.78 });

            let bnAnim: gsap.core.Timeline | null = null;
            registerCustomReveal(benefitsGrid, {
              enterRatio: 0.94,
              exitCenterRatio: 0.78,
              show: (instant) => {
                bnAnim?.kill();
                if (instant) {
                  gsap.set(cards, { y: 0, autoAlpha: 1 });
                  gsap.set(icons, { scale: 1 });
                  return;
                }
                const tl = gsap.timeline();
                tl.to(cards, {
                  y: 0,
                  autoAlpha: 1,
                  duration: 0.8,
                  stagger: 0.11,
                  ease: "power3.out",
                }).to(
                  icons,
                  { scale: 1, duration: 0.6, stagger: 0.11, ease: "back.out(1.5)" },
                  0.1,
                );
                bnAnim = tl;
              },
              hide: () => {
                bnAnim?.kill();
                const tl = gsap.timeline();
                tl.to(cards, {
                  autoAlpha: 0,
                  y: 22,
                  duration: 0.94,
                  stagger: 0.05,
                  ease: "power2.out",
                });
                bnAnim = tl;
              },
            });
          }

          // 7. Comment ça marche (#fonctionnement) — ligne tracée + étapes séquentielles
          const howSection = page.querySelector<HTMLElement>("#fonctionnement");
          if (howSection) {
            const ct = howSection.querySelector<HTMLElement>(".ct");
            if (ct) {
              registerGroupReveal(ct, ct, { enterDuration: 0.82, exitDuration: 0.92 });
            }

            const hw = howSection.querySelector<HTMLElement>(".hw");
            if (hw) {
              const line = hw.querySelector<HTMLElement>(".hwLine");
              const steps = gsap.utils.toArray<HTMLElement>(".hwStep", hw);
              const isMobile = window.matchMedia("(max-width: 960px)").matches;

              if (line) gsap.set(line, { scaleX: isMobile ? 1 : 0, scaleY: isMobile ? 0 : 1 });
              if (steps.length) gsap.set(steps, { y: 22, autoAlpha: 0 });

              let hwAnim: gsap.core.Timeline | null = null;
              registerCustomReveal(hw, {
                enterRatio: 0.94,
                exitCenterRatio: 0.78,
                show: (instant) => {
                  hwAnim?.kill();
                  if (instant) {
                    if (line) gsap.set(line, { scaleX: 1, scaleY: 1 });
                    if (steps.length) gsap.set(steps, { y: 0, autoAlpha: 1 });
                    return;
                  }
                  const tl = gsap.timeline();
                  if (line) {
                    tl.to(line, { scaleX: 1, scaleY: 1, duration: 1.0, ease: "power2.inOut" }, 0);
                  }
                  if (steps.length) {
                    tl.to(
                      steps,
                      { y: 0, autoAlpha: 1, duration: 0.72, stagger: 0.18, ease: "power3.out" },
                      0.08,
                    );
                  }
                  hwAnim = tl;
                },
                hide: () => {
                  hwAnim?.kill();
                  const tl = gsap.timeline();
                  if (steps.length) {
                    tl.to(
                      steps,
                      { autoAlpha: 0, y: 22, duration: 0.92, stagger: 0.06, ease: "power2.out" },
                      0,
                    );
                  }
                  if (line) {
                    tl.to(
                      line,
                      {
                        scaleX: isMobile ? 1 : 0,
                        scaleY: isMobile ? 0 : 1,
                        duration: 0.8,
                        ease: "power2.out",
                      },
                      0,
                    );
                  }
                  hwAnim = tl;
                },
              });
            }
          }

          // 8. Inclus (.inc) — grille compacte directionnelle
          const incGrid = page.querySelector<HTMLElement>(".inc");
          if (incGrid) {
            const incSection = incGrid.closest("section");
            const ct = incSection?.querySelector<HTMLElement>(".ct");
            if (ct) {
              registerGroupReveal(ct, ct, { enterDuration: 0.82, exitDuration: 0.92 });
            }

            const items = gsap.utils.toArray<HTMLElement>(":scope > div", incGrid);
            registerGroupReveal(incGrid, items, {
              fromY: 18,
              enterDuration: 0.72,
              enterStagger: 0.065,
              exitDuration: 0.92,
            });
          }

          // 9. Tarifs (#tarifs) — apparition directionnelle et compteurs animés à la descente
          const pricingSection = page.querySelector<HTMLElement>("#tarifs");
          if (pricingSection) {
            const notes = gsap.utils.toArray<HTMLElement>(".nt > div", pricingSection);
            const card = pricingSection.querySelector<HTMLElement>(".pc");
            const counters = gsap.utils.toArray<HTMLElement>(".cnt", pricingSection);
            const perks = gsap.utils.toArray<HTMLElement>(".pk > div", pricingSection);

            const leftCol = pricingSection.querySelector<HTMLElement>(".pr > div:first-child");
            if (leftCol) {
              registerGroupReveal(pricingSection, leftCol, {
                enterDuration: 0.84,
                exitDuration: 0.94,
              });
            }

            if (notes.length) {
              registerGroupReveal(pricingSection, notes, {
                fromX: -14,
                fromY: 0,
                enterDuration: 0.72,
                enterStagger: 0.09,
                exitDuration: 0.9,
                enterRatio: 0.9,
              });
            }

            if (card) {
              gsap.set(card, { y: 24, scale: 0.97, autoAlpha: 0 });
              gsap.set(perks, { x: -10, autoAlpha: 0 });

              const runCounters = (instant: boolean) => {
                counters.forEach((el, idx) => {
                  const target = Number(el.dataset.target ?? el.textContent ?? "0");
                  gsap.killTweensOf(el);
                  if (instant) {
                    el.textContent = String(target);
                    return;
                  }
                  const state = { val: 0 };
                  el.textContent = "0";
                  gsap.to(state, {
                    val: target,
                    duration: 1.3,
                    delay: 0.14 + idx * 0.12,
                    ease: "power3.out",
                    onUpdate: () => {
                      el.textContent = String(Math.round(state.val));
                    },
                    onComplete: () => {
                      el.textContent = String(target);
                      gsap.fromTo(
                        el,
                        { scale: 1.06 },
                        { scale: 1, duration: 0.4, ease: "power2.out" },
                      );
                    },
                  });
                });
              };

              const resetCounters = () => {
                counters.forEach((el) => {
                  gsap.killTweensOf(el);
                  el.textContent = "0";
                });
              };

              let cardAnim: gsap.core.Timeline | null = null;
              registerCustomReveal(card, {
                enterRatio: 0.94,
                exitCenterRatio: 0.78,
                show: (instant) => {
                  cardAnim?.kill();
                  runCounters(instant);
                  if (instant) {
                    gsap.set(card, { y: 0, scale: 1, autoAlpha: 1 });
                    gsap.set(perks, { x: 0, y: 0, autoAlpha: 1 });
                    return;
                  }
                  const tl = gsap.timeline();
                  tl.to(card, { y: 0, scale: 1, autoAlpha: 1, duration: 0.86, ease: "power3.out" })
                    .to(
                      perks,
                      {
                        x: 0,
                        y: 0,
                        autoAlpha: 1,
                        duration: 0.65,
                        stagger: 0.08,
                        ease: "power3.out",
                      },
                      0.18,
                    );
                  cardAnim = tl;
                },
                hide: () => {
                  cardAnim?.kill();
                  resetCounters();
                  const tl = gsap.timeline();
                  tl.to(card, {
                    autoAlpha: 0,
                    y: 24,
                    scale: 0.98,
                    duration: 0.94,
                    ease: "power2.out",
                  });
                  cardAnim = tl;
                },
              });
            }
          }

          // 10. FAQ (#faq) — entrée directionnelle + accordéons animés avec GSAP
          const faqSection = page.querySelector<HTMLElement>("#faq");
          if (faqSection) {
            const ct = faqSection.querySelector<HTMLElement>(".ct");
            if (ct) {
              registerGroupReveal(ct, ct, { enterDuration: 0.82, exitDuration: 0.92 });
            }

            const faqContainer = faqSection.querySelector<HTMLElement>(".fq");
            const faqDetails = gsap.utils.toArray<HTMLDetailsElement>(".fq details", faqSection);
            if (faqContainer && faqDetails.length) {
              registerGroupReveal(faqContainer, faqDetails, {
                fromY: 16,
                enterDuration: 0.7,
                enterStagger: 0.08,
                exitDuration: 0.9,
              });

              faqDetails.forEach((details) => {
                const summary = details.querySelector<HTMLElement>("summary");
                const body = details.querySelector<HTMLElement>(".fqBody");
                if (!summary || !body) return;

                let isAnimating = false;

                const handleSummaryClick = (event: MouseEvent) => {
                  event.preventDefault();
                  if (isAnimating) return;
                  isAnimating = true;

                  if (details.open) {
                    gsap.fromTo(
                      body,
                      { height: body.offsetHeight, autoAlpha: 1 },
                      {
                        height: 0,
                        autoAlpha: 0,
                        duration: 0.36,
                        ease: "power2.inOut",
                        onComplete: () => {
                          details.open = false;
                          gsap.set(body, { clearProps: "height,opacity,visibility" });
                          isAnimating = false;
                        },
                      },
                    );
                  } else {
                    details.open = true;
                    const targetHeight = body.scrollHeight;
                    gsap.fromTo(
                      body,
                      { height: 0, autoAlpha: 0, y: -6 },
                      {
                        height: targetHeight,
                        autoAlpha: 1,
                        y: 0,
                        duration: 0.48,
                        ease: "power3.out",
                        onComplete: () => {
                          gsap.set(body, { clearProps: "height,opacity,visibility,transform" });
                          isAnimating = false;
                        },
                      },
                    );
                  }
                };

                summary.addEventListener("click", handleSummaryClick);
                cleanups.push(() => summary.removeEventListener("click", handleSummaryClick));
              });
            }
          }

          // 11. CTA finale & Footer
          const cta = page.querySelector<HTMLElement>(".cta");
          if (cta) {
            registerGroupReveal(cta, cta, {
              fromY: 24,
              fromScale: 0.975,
              enterDuration: 0.86,
              exitDuration: 0.96,
              enterRatio: 0.94,
              exitCenterRatio: 0.78,
            });

            const ctaOrbs = gsap.utils.toArray<HTMLElement>(".orb", cta);
            if (ctaOrbs.length) {
              const ctaAmbient = gsap.timeline({ paused: true });
              ctaOrbs.forEach((orb, idx) => {
                ctaAmbient.to(
                  orb,
                  {
                    x: idx % 2 === 0 ? 30 : -26,
                    y: idx % 2 === 0 ? 18 : -20,
                    scale: 1.08,
                    duration: 14 + idx * 3,
                    repeat: -1,
                    yoyo: true,
                    ease: "sine.inOut",
                  },
                  0,
                );
              });
              ambientTimelines.push(ctaAmbient);

              ScrollTrigger.create({
                trigger: cta,
                start: "top bottom",
                end: "bottom top",
                onEnter: () => ctaAmbient.play(),
                onEnterBack: () => ctaAmbient.play(),
                onLeave: () => ctaAmbient.pause(),
                onLeaveBack: () => ctaAmbient.pause(),
              });
            }
          }

          const footer = page.querySelector<HTMLElement>(".ft");
          if (footer) {
            const cols = gsap.utils.toArray<HTMLElement>(".fg > div", footer);
            if (cols.length) {
              registerGroupReveal(footer, cols, {
                fromY: 16,
                enterDuration: 0.74,
                enterStagger: 0.08,
                exitDuration: 0.88,
                enterRatio: 0.96,
                exitCenterRatio: 0.85,
              });
            }
          }

          // Évaluation initiale (ex. arrivée directe sur une ancre comme /#tarifs)
          evaluateReveals(true);

          // Met en pause toutes les boucles lorsque l'onglet passe en arrière-plan
          const handleVisibility = () => {
            if (document.hidden) {
              ambientTimelines.forEach((tl) => tl.pause());
            } else {
              ScrollTrigger.refresh();
            }
          };
          document.addEventListener("visibilitychange", handleVisibility);
          cleanups.push(() => document.removeEventListener("visibilitychange", handleVisibility));
        });

        // Recalcule les positions ScrollTrigger une fois les polices chargées et en cas d'ancre directe
        if (document.fonts?.ready) {
          void document.fonts.ready.then(() => {
            if (!disposed) ScrollTrigger.refresh();
          });
        }
        requestAnimationFrame(() => {
          if (!disposed) ScrollTrigger.refresh();
        });

        revertAll = () => {
          cleanups.splice(0).forEach((fn) => fn());
          mm.revert();
        };
      })
      .catch(() => {
        // Fallback silencieux : tout le contenu reste visible par défaut.
      });

    return () => {
      disposed = true;
      cleanups.splice(0).forEach((fn) => fn());
      revertAll?.();
    };
  }, [pageRef, onShowcaseVisibilityChange]);
}

export function useShowcaseStepAnimation({
  pageRef,
  activeStep,
  isPaused,
  isVisible,
  onAdvanceStep,
}: UseShowcaseStepAnimationOptions) {
  // 1. Anime le contenu interne de la carte active à chaque changement d'étape
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;

    let disposed = false;
    let revertCard: (() => void) | undefined;

    void import("gsap")
      .then(({ gsap }) => {
        if (disposed) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const activeCard = page.querySelector<HTMLElement>(`.sc[data-step="${activeStep}"]`);
        if (!activeCard) return;

        const ctx = gsap.context(() => {
          if (reducedMotion) {
            if (activeStep === 1) {
              activeCard.querySelectorAll(".tk").forEach((el) => el.classList.add("is-done"));
              activeCard.querySelectorAll(".cbx").forEach((el) => el.classList.add("is-checked"));
              activeCard.querySelectorAll(".tt").forEach((el) => el.classList.add("is-done"));
              const barFill = activeCard.querySelector<HTMLElement>(".barFill");
              if (barFill) gsap.set(barFill, { scaleX: 1 });
            } else if (activeStep === 2) {
              const setA = activeCard.querySelector<HTMLElement>(".sa1");
              const setB = activeCard.querySelector<HTMLElement>(".sb1");
              if (setA) gsap.set(setA, { autoAlpha: 1 });
              if (setB) gsap.set(setB, { autoAlpha: 0 });
            } else if (activeStep === 3) {
              const oldCard = activeCard.querySelector<HTMLElement>(".ba .o");
              const newCard = activeCard.querySelector<HTMLElement>(".ba .n");
              if (oldCard) gsap.set(oldCard, { autoAlpha: 0 });
              if (newCard) gsap.set(newCard, { autoAlpha: 1 });
            }

            gsap.fromTo(
              activeCard,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.16, clearProps: "opacity,visibility" },
            );
            return;
          }

          gsap.fromTo(
            activeCard,
            { autoAlpha: 0, y: 16 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.58,
              ease: "power3.out",
              clearProps: "transform",
            },
          );

          // Étape 0 : saisie progressive + sélection de domaine + impulsion bouton
          if (activeStep === 0) {
            const tyText = activeCard.querySelector<HTMLElement>(".tyText");
            const tyCaret = activeCard.querySelector<HTMLElement>(".tyCaret");
            const field = activeCard.querySelector<HTMLElement>(".fld");
            const chips = gsap.utils.toArray<HTMLElement>(".ch", activeCard);
            const ctaBtn = activeCard.querySelector<HTMLElement>(".press");

            if (tyCaret) {
              gsap.to(tyCaret, {
                autoAlpha: 0,
                duration: 0.52,
                repeat: -1,
                yoyo: true,
                ease: "steps(1)",
              });
            }

            if (tyText) {
              const tl = gsap.timeline();
              PROMPT_SCENARIOS.forEach((scenario, sIdx) => {
                const chars = { count: 0 };
                tl.call(() => {
                  field?.classList.add("is-focused");
                  chips.forEach((chip, cIdx) => {
                    chip.classList.toggle("is-selected", cIdx === scenario.chipIndex);
                  });
                });
                tl.to(chars, {
                  count: scenario.text.length,
                  duration: 1.35,
                  ease: "none",
                  onUpdate: () => {
                    tyText.textContent = scenario.text.slice(0, Math.round(chars.count));
                  },
                });
                if (sIdx === PROMPT_SCENARIOS.length - 1 && ctaBtn) {
                  tl.to(ctaBtn, {
                    scale: 0.95,
                    duration: 0.22,
                    yoyo: true,
                    repeat: 1,
                    ease: "power2.inOut",
                  });
                }
                tl.to({}, { duration: sIdx === PROMPT_SCENARIOS.length - 1 ? 1.9 : 1.0 });
              });
            }
          }

          // Étape 1 : cochage séquentiel des sous-tâches + barre GPU + badge d'encouragement
          if (activeStep === 1) {
            const rows = gsap.utils.toArray<HTMLElement>(".tk", activeCard);
            const boxes = gsap.utils.toArray<HTMLElement>(".cbx", activeCard);
            const titles = gsap.utils.toArray<HTMLElement>(".tt", activeCard);
            const barFill = activeCard.querySelector<HTMLElement>(".barFill");
            const milestone = activeCard.querySelector<HTMLElement>(".rise");

            rows.forEach((r) => r.classList.remove("is-done"));
            boxes.forEach((b) => b.classList.remove("is-checked"));
            titles.forEach((t) => t.classList.remove("is-done"));
            if (barFill) gsap.set(barFill, { scaleX: 0 });
            if (milestone) gsap.set(milestone, { autoAlpha: 0, y: 12 });

            const tl = gsap.timeline({ delay: 0.4 });
            rows.forEach((row, idx) => {
              const stepTime = idx * 1.65;
              tl.call(
                () => {
                  row.classList.add("is-done");
                  boxes[idx]?.classList.add("is-checked");
                  titles[idx]?.classList.add("is-done");
                },
                undefined,
                stepTime,
              );
              if (barFill) {
                tl.to(
                  barFill,
                  {
                    scaleX: (idx + 1) / rows.length,
                    duration: 0.8,
                    ease: "power3.out",
                  },
                  stepTime + 0.08,
                );
              }
            });

            if (milestone) {
              tl.to(
                milestone,
                {
                  autoAlpha: 1,
                  y: 0,
                  duration: 0.65,
                  ease: "back.out(1.4)",
                  clearProps: "transform",
                },
                rows.length * 1.65 - 0.1,
              );
            }
          }

          // Étape 2 : régénération des ressources (cartes A -> rotation icône -> cartes B)
          if (activeStep === 2) {
            const setA = activeCard.querySelector<HTMLElement>(".sa1");
            const setB = activeCard.querySelector<HTMLElement>(".sb1");
            const refreshIcon = activeCard.querySelector<SVGElement>(".btn svg");
            const newBadge = activeCard.querySelector<HTMLElement>(".pl2.a");

            if (setA && setB) {
              gsap.set(setA, { autoAlpha: 1, y: 0 });
              gsap.set(setB, { autoAlpha: 0, y: 16 });
              if (newBadge) gsap.set(newBadge, { autoAlpha: 0.45, scale: 0.94 });

              const tl = gsap.timeline({ delay: 1.9 });
              if (refreshIcon) {
                tl.to(refreshIcon, {
                  rotation: 360,
                  duration: 0.9,
                  ease: "power2.inOut",
                  clearProps: "transform",
                });
              }
              tl.to(
                setA,
                {
                  autoAlpha: 0,
                  y: -12,
                  duration: 0.48,
                  ease: "power2.in",
                },
                "-=0.35",
              );
              tl.to(
                setB,
                {
                  autoAlpha: 1,
                  y: 0,
                  duration: 0.7,
                  ease: "power3.out",
                },
                "-=0.14",
              );
              if (newBadge) {
                tl.to(
                  newBadge,
                  {
                    autoAlpha: 1,
                    scale: 1,
                    duration: 0.5,
                    ease: "back.out(1.6)",
                    clearProps: "transform",
                  },
                  "-=0.36",
                );
              }
            }
          }

          // Étape 3 : adaptation de rythme (5 h -> 1 h par semaine)
          if (activeStep === 3) {
            const oldCard = activeCard.querySelector<HTMLElement>(".ba .o");
            const newCard = activeCard.querySelector<HTMLElement>(".ba .n");

            if (oldCard && newCard) {
              gsap.set(oldCard, { autoAlpha: 1, y: 0, scale: 1 });
              gsap.set(newCard, { autoAlpha: 0, y: 18, scale: 0.98 });

              const tl = gsap.timeline({ delay: 1.8 });
              tl.to(oldCard, {
                autoAlpha: 0,
                y: -14,
                scale: 0.96,
                duration: 0.55,
                ease: "power2.inOut",
              });
              tl.to(
                newCard,
                {
                  autoAlpha: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.7,
                  ease: "power3.out",
                },
                "-=0.2",
              );
            }
          }
        }, activeCard);

        revertCard = () => ctx.revert();
      })
      .catch(() => {
        // Fallback silencieux
      });

    return () => {
      disposed = true;
      revertCard?.();
    };
  }, [pageRef, activeStep]);

  const progressTweenRef = useRef<{ play: () => void; pause: () => void; kill: () => void } | null>(
    null,
  );
  const shouldPlayRef = useRef(false);

  // 2. Barre de progression et rotation automatique (creee par etape, pause/reprise sans reinitialisation)
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;

    void import("gsap")
      .then(({ gsap }) => {
        if (disposed) return;

        const allBars = gsap.utils.toArray<HTMLElement>(".siProgress", page);
        allBars.forEach((bar) => {
          gsap.killTweensOf(bar);
          gsap.set(bar, { scaleX: 0 });
        });

        const activeBar = page.querySelector<HTMLElement>(
          `.si[data-step="${activeStep}"] .siProgress`,
        );
        if (!activeBar) return;

        const progressTween = gsap.fromTo(
          activeBar,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: SHOWCASE_STEP_DURATION,
            ease: "none",
            paused: !shouldPlayRef.current,
            onComplete: () => {
              if (!disposed) onAdvanceStep();
            },
          },
        );

        progressTweenRef.current = progressTween;
      })
      .catch(() => {
        // Fallback silencieux
      });

    return () => {
      disposed = true;
      progressTweenRef.current?.kill();
      progressTweenRef.current = null;
    };
  }, [pageRef, activeStep, onAdvanceStep]);

  // 3. Pause / reprise fluide sans relancer la barre depuis zero
  useEffect(() => {
    const shouldPlay = isVisible && !isPaused;
    shouldPlayRef.current = shouldPlay;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = progressTweenRef.current;
    if (!tween) return;

    if (shouldPlay) {
      tween.play();
    } else {
      tween.pause();
    }
  }, [isPaused, isVisible]);
}
