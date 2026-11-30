import { useEffect } from "react";
import { motionScope, tween } from "./motion";

// CSS owns appearance. This effect owns only the original scroll/counter/ambient choreography.
export function useDecorations(reduced: boolean) {
  useEffect(() => {
    const scope = motionScope();
    const cleanups: (() => void)[] = [];
    const all = (selector: string, root: ParentNode = document) =>
      Array.from(root.querySelectorAll<HTMLElement>(selector));
    const counters = (root: ParentNode, delay = 0) =>
      all(".cnt", root).forEach((el) => {
        const to = parseFloat(el.dataset.to ?? ""),
          dec = parseInt(el.dataset.dec ?? "0", 10),
          suffix = el.dataset.suf ?? "";
        const format = (v: number) =>
          (dec ? v.toFixed(dec) : Math.round(v).toLocaleString()) + suffix;
        if (Number.isNaN(to)) return;
        if (reduced) {
          el.textContent = format(to);
          return;
        }
        el.textContent = format(0);
        scope.later(
          () =>
            tween(scope, 0, to, 1300, (v) => {
              el.textContent = format(v);
            }),
          delay,
        );
      });
    const stagger = (selector: string, delay: (i: number) => number) =>
      all(selector).forEach((el, i) =>
        el.style.setProperty("--d", delay(i) + "s"),
      );
    stagger(".steps .step", (i) => (i % 2) * 0.12 + Math.floor(i / 2) * 0.1);
    stagger(".grid .card", (i) => i * 0.15);
    stagger(".lead.reveal", () => 0.1);
    const revealEls = all(".reveal");
    const reveal = (el: HTMLElement) => {
      el.classList.add("in");
      const delay = parseFloat(el.style.getPropertyValue("--d")) || 0;
      scope.later(() => el.classList.add("done"), 1100 + delay * 1000);
      if (el.querySelector(".cnt") || el.id === "about")
        scope.later(() => counters(el, 500), 0);
    };
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              reveal(entry.target as HTMLElement);
              observer.unobserve(entry.target);
            }
          }),
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
      revealEls.forEach((el) => observer.observe(el));
      cleanups.push(() => observer.disconnect());
    } else revealEls.forEach(reveal);
    const links = all(".sn");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (entry.isIntersecting)
              links.forEach((link) =>
                link.classList.toggle(
                  "on",
                  link.getAttribute("href") === "#" + entry.target.id,
                ),
              );
          }),
        { rootMargin: "-40% 0px -50% 0px" },
      );
      ["top", "scanner", "how", "model"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
      cleanups.push(() => observer.disconnect());
    }
    let ticking = false;
    const progress = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const bar = document.getElementById("progress");
      if (bar)
        bar.style.transform =
          "scaleX(" +
          (height > 0 ? Math.min(1, window.scrollY / height) : 0) +
          ")";
      if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 4
      )
        revealEls.forEach((el) => {
          if (!el.classList.contains("in")) reveal(el);
        });
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        scope.frame(progress);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener("scroll", onScroll));
    progress();
    all(".card").forEach((el) => {
      const move = (event: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", event.clientX - rect.left + "px");
        el.style.setProperty("--my", event.clientY - rect.top + "px");
      };
      el.addEventListener("pointermove", move);
      cleanups.push(() => el.removeEventListener("pointermove", move));
    });
    const embers = document.getElementById("embers");
    if (!reduced && embers) {
      for (let i = 0; i < 18; i++) {
        const el = document.createElement("i");
        el.className = "ember";
        Object.entries({
          "--x": Math.random() * 100 + "%",
          "--s": 2 + Math.random() * 3 + "px",
          "--dx": Math.random() * 120 - 60 + "px",
          "--t": 9 + Math.random() * 10 + "s",
          "--d": -Math.random() * 18 + "s",
        }).forEach(([key, value]) => el.style.setProperty(key, value));
        embers.appendChild(el);
        cleanups.push(() => el.remove());
      }
    }
    const proof = document.getElementById("proof");
    if (proof) counters(proof, 1600);
    return () => {
      scope.dispose();
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [reduced]);
}
