import { useEffect, useState } from "react";
export default function useCountUp(target, duration = 1500) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!target || isNaN(target)) return;
    const end       = parseFloat(target);
    const steps     = 60;
    const stepTime  = duration / steps;
    const increment = end / steps;
    let step        = 0;
    const timer = setInterval(() => {
      step++;
      const current = increment * step;
      if (step >= steps) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(current);
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}