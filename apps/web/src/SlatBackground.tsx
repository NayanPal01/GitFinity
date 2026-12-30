import { lazy, Suspense } from "react";
import { useReducedMotion } from "motion/react";

const MicroSlats = lazy(() => import("./bits/MicroSlats"));

export function SlatBackground() {
  const reduced = useReducedMotion();
  return <div className="slat-background" aria-hidden="true">
    <Suspense fallback={null}>
      <MicroSlats backgroundColor="#0b0b0c" color="#a855f7" glintColor="#f9ebff"
        slatWidth={6} slatHeight={16} gap={4} speed={.55} interactive={!reduced} paused={!!reduced}/>
    </Suspense>
  </div>;
}
