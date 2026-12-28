import React, { useRef, useLayoutEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Footer from './Footer';

// Route order defines slide direction
const ROUTE_ORDER = ['/Dashboard', '/Missions', '/Calendrier', '/Analyses', '/Parametres'];

function getRouteIndex(pathname) {
  const idx = ROUTE_ORDER.findIndex(r => pathname.startsWith(r));
  return idx === -1 ? 0 : idx;
}

const variants = {
  enter: (direction) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction < 0 ? '100%' : '-100%',
    opacity: 0,
  }),
};

export default function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const prevIndexRef = useRef(getRouteIndex(location.pathname));
  const currIndex = getRouteIndex(location.pathname);
  const direction = currIndex - prevIndexRef.current;

  // Update ref after computing direction
  useLayoutEffect(() => {
    prevIndexRef.current = currIndex;
  });

  return (
    <AnimatePresence mode="wait" custom={direction} initial={false}>
      <motion.div
        key={location.pathname}
        custom={direction}
        variants={variants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ type: 'tween', ease: [0.25, 0.46, 0.45, 0.94], duration: 0.22 }}
        style={{ position: 'absolute', inset: 0, overflow: 'hidden auto', WebkitOverflowScrolling: 'touch' }}
        className="p-4 lg:p-6 pb-20 lg:pb-6"
      >
        {outlet}
        {/* Footer visible on mobile inside the scrollable area */}
        <div className="lg:hidden mt-6">
          <Footer />
        </div>
      </motion.div>
    </AnimatePresence>
  );
}