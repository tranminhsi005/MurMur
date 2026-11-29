import { AnimatePresence, motion, useReducedMotion } from "motion/react";

// Chuẩn animation chung: firstAnimation = trạng thái bắt đầu,
// lastAnimation = trạng thái kết thúc khi rời khỏi giao diện.
export function AnimatedPresence({
  children,
  visible = true,
  firstAnimation = { opacity: 0, y: 12 },
  lastAnimation = { opacity: 0, y: -8 },
  transition = { duration: 0.24, ease: "easeOut" },
  className,
}) {
  const reducedMotion = useReducedMotion();
  const initial = reducedMotion ? { opacity: 0 } : firstAnimation;
  const exit = reducedMotion ? { opacity: 0 } : lastAnimation;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {visible && (
        <motion.div
          initial={initial}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={exit}
          transition={transition}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { AnimatePresence, motion };
