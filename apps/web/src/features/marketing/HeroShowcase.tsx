import React, { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { HeroStaticFallback } from "./HeroStaticFallback";

const HeroStageCanvas = lazy(() => import("./HeroStageCanvas"));

function prefersReducedMotion(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hasWebGlSupport(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HeroShowcase() {
  const [useStatic, setUseStatic] = useState<boolean>(
    () => prefersReducedMotion() || !hasWebGlSupport(),
  );

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      if (mq.matches) setUseStatic(true);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handleFallback = useCallback(() => {
    setUseStatic(true);
  }, []);

  if (useStatic) {
    return <HeroStaticFallback />;
  }

  return (
    <Suspense fallback={<HeroStaticFallback />}>
      <HeroStageCanvas onFallback={handleFallback} />
    </Suspense>
  );
}
