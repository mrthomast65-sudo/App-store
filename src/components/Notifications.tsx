import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, Info, CheckCircle2, AlertCircle, ShoppingCart } from 'lucide-react';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'cart';
  message: string;
  title?: string;
}

const NotificationToast = ({ notification, onRemove }: { notification: Notification, onRemove: (id: string) => void }) => {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(notification.id), 5000);
    return () => clearTimeout(timer);
  }, [notification.id, onRemove]);

  const icons = {
    info: <Info className="w-5 h-5 text-neon-blue" />,
    success: <CheckCircle2 className="w-5 h-5 text-green-500" />,
    warning: <AlertCircle className="w-5 h-5 text-yellow-500" />,
    error: <X className="w-5 h-5 text-red-500" />,
    cart: <ShoppingCart className="w-5 h-5 text-neon-blue shadow-[0_0_10px_#00E5FF]" />
  };

  const bgColors = {
    info: "bg-zinc-950 border-neon-blue/20",
    success: "bg-zinc-950 border-green-500/20",
    warning: "bg-zinc-950 border-yellow-500/20",
    error: "bg-zinc-950 border-red-500/20",
    cart: "bg-zinc-950 border-neon-blue/40 shadow-[0_0_30px_rgba(0,229,255,0.1)]"
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 50, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.9, transition: { duration: 0.2 } }}
      className={`w-80 p-5 border rounded-2xl flex items-start gap-4 mb-3 relative overflow-hidden backdrop-blur-xl ${bgColors[notification.type]}`}
    >
      <div className="shrink-0 mt-1">
        {icons[notification.type]}
      </div>
      <div className="flex-grow">
        {notification.title && (
          <h4 className="text-[10px] font-black uppercase tracking-widest text-white mb-1">{notification.title}</h4>
        )}
        <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-tight leading-relaxed">{notification.message}</p>
      </div>
      <button 
        onClick={() => onRemove(notification.id)}
        className="shrink-0 p-1 text-zinc-700 hover:text-white transition-colors"
      >
        <X className="w-3 h-3" />
      </button>
      
      {/* Timer Bar */}
      <motion.div 
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: 5, ease: "linear" }}
        className={`absolute bottom-0 left-0 right-0 h-0.5 origin-left ${notification.type === 'cart' || notification.type === 'info' ? 'bg-neon-blue' : notification.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
      />
    </motion.div>
  );
};

export const NotificationContainer = ({ notifications, onRemove }: { notifications: Notification[], onRemove: (id: string) => void }) => {
  return (
    <div className="fixed top-8 right-8 z-[200] flex flex-col items-end pointer-events-none">
      <AnimatePresence mode="popLayout">
        {notifications.map(notification => (
          <div key={notification.id} className="pointer-events-auto">
            <NotificationToast notification={notification} onRemove={onRemove} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default NotificationContainer;
