import { useEffect, useState } from 'react';

// True from the first time the element is at least half on screen, until the component unmounts.
// Returns a callback ref, so it also works for elements that only render once their data lands.
export function useInViewOnce<T extends Element>() {
  const [node, setNode] = useState<T | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!node || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, seen]);

  return [setNode, seen] as const;
}
