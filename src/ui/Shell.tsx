import { memo } from "react";
import { useRef, type CSSProperties } from "react";
import { Proof, ModelReport } from "./ModelReport";
import { Scanner, type ScanController } from "../scanner/Scanner";
import { Explainability } from "../scanner/Explainability";

function HammerView() {
  const forge = useRef<HTMLDivElement>(null);
  const swing = () => {
    const el = forge.current;
    if (el) {
      // Finish an active strike; replay from the matching resting pose without snapping.
      if (el.querySelector(".hammer")?.getAnimations().some(a => a.playState === "running")) return;
      el.classList.remove("play");
      void el.offsetWidth;
      el.classList.add("play");
    }
  };
  return (
    <div
      className="forge play"
      id="forge"
      role="button"
      tabIndex={0}
      aria-label="Replay the hammer strike animation"
      ref={forge}
      onClick={swing}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          swing();
        }
      }}
    >
      <div className="plate">
        <span>{"HAMMER"}</span>
      </div>
      <svg className="hammer" viewBox="0 0 80 130" aria-hidden="true" data-pivot-x="40" data-pivot-y="12" data-face-y="129">
        <defs>
          <linearGradient id="hd" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor="#514d49" />
            <stop offset=".22" stopColor="#aaa6a0" />
            <stop offset=".38" stopColor="#77736e" />
            <stop offset=".78" stopColor="#494642" />
            <stop offset="1" stopColor="#272522" />
          </linearGradient>
          <linearGradient id="handle" x1="0" x2="1">
            <stop offset="0" stopColor="#4f2e1a" />
            <stop offset=".4" stopColor="#96623b" />
            <stop offset=".7" stopColor="#7a4a2a" />
            <stop offset="1" stopColor="#4f301d" />
          </linearGradient>
          <pattern id="grain" width="6" height="19" patternUnits="userSpaceOnUse">
            <path d="M2 0Q0 9 2 19M5 4L4 14" fill="none" stroke="#28190e" strokeWidth=".65" opacity=".28" />
          </pattern>
        </defs>
        <rect x="34" y="0" width="12" height="100" rx="5" fill="url(#handle)" />
        <rect x="35" y="3" width="10" height="94" rx="4" fill="url(#grain)" />
        <path d="M36 6v70" stroke="#d8a574" strokeWidth=".7" opacity=".3" />
        <rect x="31" y="79" width="18" height="12" rx="2" fill="#4a4540" stroke="#292623" />
        <rect className="hammer-head" x="2" y="86" width="76" height="42" rx="7" fill="url(#hd)" stroke="#211e1b" strokeWidth="2" />
        <path d="M10 89H70Q75 89 75 95" fill="none" stroke="#e7e2da" strokeWidth="1.4" opacity=".55" />
        <path d="M8 121H72" stroke="#1d1b19" strokeWidth="3" opacity=".5" />
        <path d="M10 126H70" stroke="#b0aaa1" strokeWidth="1" opacity=".45" />
      </svg>
      <div className="ring"></div>
      <i
        className="spark"
        style={{ "--x": "-70px", "--y": "-50px" } as CSSProperties}
      ></i>
      <i
        className="spark"
        style={{ "--x": "-40px", "--y": "-78px" } as CSSProperties}
      ></i>
      <i
        className="spark"
        style={{ "--x": "-10px", "--y": "-90px" } as CSSProperties}
      ></i>
      <i
        className="spark"
        style={{ "--x": "22px", "--y": "-84px" } as CSSProperties}
      ></i>
      <i
        className="spark"
        style={{ "--x": "56px", "--y": "-66px" } as CSSProperties}
      ></i>
      <i
        className="spark"
        style={{ "--x": "84px", "--y": "-38px" } as CSSProperties}
      ></i>
    </div>
  );
}
function LandingView({ onStart }: { onStart: () => void }) {
  return (
    <header className="hero" id="top">
      <Hammer />
      <p className="hint">{"Click the nameplate to swing again"}</p>
      <p className="tag">{"SCAN. SCORE. BLOCK."}</p>
      <h1>
        {"Hit The Spam Before It Hits "}
        <span className="hw">{"Your Inbox"}</span>
      </h1>
      <p className="sub">
        {
          "Paste any email. HAMMER scans it, scores it with a machine learning model and shows you exactly why."
        }
      </p>
      <div className="stats-row" id="proof">
        <Proof />
      </div>
      <a className="cta" href="#scanner" id="start" onClick={onStart}>
        {"Start Scanning →"}
      </a>
    </header>
  );
}
export function Shell({
  scan,
  onStart,
}: {
  scan: ScanController;
  onStart: () => void;
}) {
  return (
    <>
      <div id="progress" aria-hidden="true"></div>
      <div className="embers" id="embers" aria-hidden="true"></div>
      <aside className="sidenav" aria-label="Page sections">
        <a className="sn on" href="#top" aria-label="Home">
          <svg viewBox="0 0 24 24">
            <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"></path>
          </svg>
          <span className="lb">{"Home"}</span>
        </a>
        <a className="sn" href="#scanner" aria-label="Scanner">
          <svg viewBox="0 0 24 24">
            <path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16"></path>
          </svg>
          <span className="lb">{"Scanner"}</span>
        </a>
        <a className="sn" href="#how" aria-label="How it works">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9"></circle>
            <path d="M12 11v5M12 8h.01"></path>
          </svg>
          <span className="lb">{"How it works"}</span>
        </a>
        <a className="sn" href="#model" aria-label="Model">
          <svg viewBox="0 0 24 24">
            <path d="M5 20V10M12 20V4M19 20v-7"></path>
          </svg>
          <span className="lb">{"Model"}</span>
        </a>
      </aside>
      <div className="wrap">
        <nav>
          <div className="logo">{"HAMMER"}</div>
        </nav>
        <Landing onStart={onStart} />
        <Scanner scan={scan} />
        <Explainability scan={scan} />
        <section id="model">
          <h2 className="reveal">{"The model behind it"}</h2>
          <p className="lead reveal">
            {
              "Which model made the call, how many emails it learned from, and how it scored on emails it had never seen."
            }
          </p>
          <div className="model reveal" id="about">
            <ModelReport />
          </div>
        </section>
        <footer>
          {"HAMMER · Python (scikit-learn) + JavaScript · "}
          <a
            href="https://github.com/AKIB2005/email-spam-detector"
            target="_blank"
            rel="noopener"
          >
            {"Source on GitHub"}
          </a>
        </footer>
      </div>
    </>
  );
}

export const Landing = memo(LandingView);

export const Hammer = memo(HammerView);
