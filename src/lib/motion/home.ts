import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const motion = {
  duration: 0.64,
  ease: "power3.out",
  distance: 22,
  distanceMobile: 12,
  stagger: 0.09,
  scrub: 0.3,
  sceneTravel: 0.22,
  sceneTravelMobile: 0.42,
} as const;

export function initMotion() {
  gsap.registerPlugin(ScrollTrigger);
  const context = gsap.matchMedia();
  context.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      compact: "(max-width: 47.99rem)",
    },
    ({ conditions }) => {
      if (!conditions?.motion) return;
      const contextSnapshot = new Map<SVGGElement, string>();
      const compact = conditions.compact;
      const distance = compact ? motion.distanceMobile : motion.distance;
      const hero = document.querySelector("[data-signature]");
      if (hero) {
        const layers = [...hero.querySelectorAll<SVGGElement>("[data-layer]")];
        const state = { progress: 0 };
        const update = () => {
          for (const layer of layers) {
            const { x, shift, angle } = layer.dataset;
            const remaining = 1 - state.progress;
            layer.setAttribute(
              "transform",
              `translate(${Number(x) * remaining} ${Number(shift) * state.progress}) rotate(${Number(angle) * remaining})`,
            );
          }
        };
        gsap.to(state, {
          progress: 1,
          ease: "none",
          onUpdate: update,
          scrollTrigger: {
            trigger: hero,
            start: 0,
            end: () =>
              hero.clientHeight *
              (compact ? motion.sceneTravelMobile : motion.sceneTravel),
            scrub: compact ? true : motion.scrub,
          },
        });
        for (const layer of layers) {
          contextSnapshot.set(layer, layer.getAttribute("transform") ?? "");
        }
      }
      for (const group of document.querySelectorAll("[data-reveal-group]")) {
        const items = [...group.querySelectorAll<HTMLElement>("[data-reveal]")];
        items.forEach((element, i) => {
          if (element.getBoundingClientRect().top <= window.innerHeight) return;
          gsap.from(element, {
            y: distance,
            opacity: 0.97,
            duration: motion.duration,
            ease: motion.ease,
            delay: compact ? 0 : (i % 4) * motion.stagger,
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: element, start: "top 94%", once: true },
          });
        });
      }
      return () => {
        contextSnapshot.forEach((transform, layer) =>
          layer.setAttribute("transform", transform),
        );
        contextSnapshot.clear();
      };
    },
  );
  const leave = (event: PageTransitionEvent) => {
    if (!event.persisted) {
      context.revert();
      window.removeEventListener("pagehide", leave);
    }
  };
  window.addEventListener("pagehide", leave);
}
