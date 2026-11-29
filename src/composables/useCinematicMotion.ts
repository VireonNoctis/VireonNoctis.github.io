import { onBeforeUnmount, onMounted } from "vue";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

let lenis: Lenis | null = null;
let ticker: ((time: number) => void) | null = null;
let context: gsap.Context | null = null;

export function useCinematicMotion() {
  onMounted(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    lenis = new Lenis({
      autoRaf: false,
      duration: 1.05,
      easing: (progress) => 1 - Math.pow(1 - progress, 4),
      smoothWheel: true,
      wheelMultiplier: 0.88,
      syncTouch: false
    });
    lenis.on("scroll", ScrollTrigger.update);
    ticker = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(ticker);

    context = gsap.context(() => {
      const hero = gsap.timeline({ delay: 0.12, defaults: { ease: "power4.out" } });
      hero
        .fromTo(".hero-kicker", { autoAlpha: 0, y: 14 }, {
          autoAlpha: 1, y: 0, duration: 0.72, clearProps: "transform,opacity,visibility"
        }, 0)
        .fromTo(".hero h1", { autoAlpha: 0, scale: 0.92, filter: "blur(18px)" }, {
          autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.25,
          clearProps: "transform,opacity,visibility,filter"
        }, 0.12)
        .fromTo(".hero-intro", { autoAlpha: 0, y: 18 }, {
          autoAlpha: 1, y: 0, duration: 0.82, clearProps: "transform,opacity,visibility"
        }, 0.72)
        .fromTo(".hero-actions", { autoAlpha: 0, y: 12 }, {
          autoAlpha: 1, y: 0, duration: 0.68, clearProps: "transform,opacity,visibility"
        }, 0.92);

      const showcase = document.querySelector<HTMLElement>(".showcase-layout");
      const stack = showcase?.querySelector<HTMLElement>(".showcase-stack-column");
      const projects = showcase?.querySelector<HTMLElement>(".showcase-project-column");

      if (showcase && stack && projects) {
        const synchronizedColumns = gsap.timeline({
          scrollTrigger: {
            trigger: showcase,
            start: "top 82%",
            end: "top 30%",
            scrub: 0.9
          }
        });
        synchronizedColumns
          .fromTo(stack, { autoAlpha: 0, x: -42, y: 20 }, {
            autoAlpha: 1, x: 0, y: 0, duration: 1, ease: "none"
          }, 0)
          .fromTo(projects, { autoAlpha: 0, x: 42, y: 20 }, {
            autoAlpha: 1, x: 0, y: 0, duration: 1, ease: "none"
          }, 0);
      }

      const revealSelector = [
        ".statistics-card", ".connect-card", ".archive-card", ".favorites-section"
      ].join(", ");
      gsap.utils.toArray<HTMLElement>(revealSelector).forEach((element, index) => {
        gsap.fromTo(element, { autoAlpha: 0, y: 22 }, {
          autoAlpha: 1, y: 0, duration: 0.78,
          delay: Math.min((index % 4) * 0.04, 0.12),
          ease: "power3.out",
          clearProps: "transform,opacity,visibility",
          scrollTrigger: { trigger: element, start: "top 91%", once: true }
        });
      });
    }, document.body);

    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  });

  function scrollTo(target: HTMLElement, offset = -104): boolean {
    if (!lenis) return false;
    lenis.scrollTo(target, { offset, duration: 1.05 });
    return true;
  }

  onBeforeUnmount(() => {
    context?.revert();
    context = null;
    if (ticker) gsap.ticker.remove(ticker);
    ticker = null;
    lenis?.destroy();
    lenis = null;
  });

  return { scrollTo };
}
