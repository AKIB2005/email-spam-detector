import { useCallback, useEffect, useMemo, useRef } from "react";

import { Shell } from "./ui/Shell";
import { useScanner } from "./scanner/useScanner";
import { loadClassifier } from "./scanner/engine";
import { useDecorations } from "./ui/useDecorations";
import { motionScope } from "./ui/motion";

export function App() {
  const reduced = useMemo(
    () =>
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    [],
  );
  const classifier = useMemo(loadClassifier, []);
  const scan = useScanner(reduced, classifier);
  useDecorations(reduced);
  const focusScope = useRef(motionScope());
  useEffect(() => () => focusScope.current.dispose(), []);
  const onStart = useCallback(() => {
    focusScope.current.dispose();
    focusScope.current = motionScope();
    focusScope.current.later(
      () => document.getElementById("subject")?.focus({ preventScroll: true }),
      600,
    );
  }, []);
  return <Shell scan={scan} onStart={onStart} />;
}
