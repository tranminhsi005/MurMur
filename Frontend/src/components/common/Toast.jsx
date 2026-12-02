import { AnimatePresence, motion } from "motion/react";

function Toast({ message }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key="murmur-toast"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.94 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-1/2 z-[170] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-border-subtle bg-accent-solid px-5 py-2.5 text-center text-sm font-semibold text-on-accent shadow-xl lg:bottom-8"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Toast;
