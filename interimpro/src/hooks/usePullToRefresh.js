import { useEffect, useRef, useState } from 'react';

/**
 * Pull-to-refresh hook for mobile.
 * @param {Function} onRefresh - async function to call on refresh
 * @param {Object} options - { threshold: 80, containerRef }
 */
export function usePullToRefresh(onRefresh, { threshold = 80 } = {}) {
  const [pulling, setPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);

  useEffect(() => {
    const onTouchStart = (e) => {
      // Only trigger if at top of page
      if (window.scrollY === 0) {
        startY.current = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e) => {
      if (startY.current === null) return;
      const dist = e.touches[0].clientY - startY.current;
      if (dist > 0 && window.scrollY === 0) {
        setPulling(true);
        setPullDistance(Math.min(dist, threshold * 1.5));
      }
    };

    const onTouchEnd = async () => {
      if (pulling && pullDistance >= threshold) {
        setRefreshing(true);
        setPulling(false);
        setPullDistance(0);
        await onRefresh();
        setRefreshing(false);
      } else {
        setPulling(false);
        setPullDistance(0);
      }
      startY.current = null;
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd);

    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, [pulling, pullDistance, threshold, onRefresh]);

  return { pulling, pullDistance, refreshing };
}