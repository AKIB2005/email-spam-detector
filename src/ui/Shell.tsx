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
      <svg className="hammer" viewBox="0 0 80 130" aria-hidden="true">
        <defs>
          <linearGradient id="hd" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a8480"></stop>
            <stop offset="1" stopColor="#3a3532"></stop>
          </linearGradient>
        </defs>
        <rect x="34" y="0" width="12" height="100" rx="5" fill="#7a4a2a"></rect>
        <rect
          x="1"
          y="86"
          width="78"
          height="43"
          rx="8"
          fill="url(#hd)"
          stroke="#1a1716"
          strokeWidth="2"
        ></rect>
        <rect
          x="7"
          y="92"
          width="66"
          height="5"
          rx="2.5"
          fill="#fff"
          opacity=".18"
        ></rect>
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
      <i
        className="spark"
        style={{ "--x": "-90px", "--y": "-16px" } as CSSProperties}
      ></i>
      <i
        className="spark"
        style={{ "--x": "96px", "--y": "-12px" } as CSSProperties}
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
