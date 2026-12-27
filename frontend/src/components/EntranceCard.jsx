import { motion } from 'framer-motion';

export default function EntranceCard({
  children,
  animateEntrance = false,
  index = 0,
  className = '',
}) {
  if (!animateEntrance) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 24,
        mass: 0.9,
        delay: 0.16 + index * 0.065,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
