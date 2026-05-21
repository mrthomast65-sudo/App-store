import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Zap, Activity, Monitor, ChevronRight, Layout, Star } from 'lucide-react';

interface Build {
  id: string;
  name: string;
  tier: "Entry" | "Mid" | "High" | "Ultra";
  cpu: string;
  gpu: string;
  ram: string;
  price: number;
  image: string;
  fps: Record<string, number>;
}

const BUILDS: Build[] = [
  {
    id: "b1",
    name: "Neon Entry Node",
    tier: "Entry",
    cpu: "Intel i5-13400F",
    gpu: "RTX 4060",
    ram: "16GB DDR4",
    price: 899,
    image: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=400&auto=format&fit=crop",
    fps: { "Valorant": 280, "Warzone": 90, "Cyberpunk": 55 }
  },
  {
    id: "b2",
    name: "Quantum Striker",
    tier: "Mid",
    cpu: "Ryzen 7 7800X3D",
    gpu: "RTX 4070 Super",
    ram: "32GB DDR5",
    price: 1599,
    image: "https://images.unsplash.com/photo-1591488320449-011701bb6704?q=80&w=400&auto=format&fit=crop",
    fps: { "Valorant": 550, "Warzone": 160, "Cyberpunk": 95 }
  },
  {
    id: "b3",
    name: "Titan Predator",
    tier: "High",
    cpu: "Intel i9-14900K",
    gpu: "RTX 4080 Super",
    ram: "64GB DDR5",
    price: 2499,
    image: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=400&auto=format&fit=crop",
    fps: { "Valorant": 800, "Warzone": 210, "Cyberpunk": 125 }
  },
  {
    id: "b4",
    name: "Singularity Overlord",
    tier: "Ultra",
    cpu: "Intel i9-14900K",
    gpu: "RTX 4090",
    ram: "128GB DDR5",
    price: 3999,
    image: "https://images.unsplash.com/photo-1625842268584-8f3bf9ff967e?q=80&w=400&auto=format&fit=crop",
    fps: { "Valorant": 950, "Warzone": 280, "Cyberpunk": 165 }
  }
];

const PCBuilder = ({ isDarkMode }: { isDarkMode: boolean }) => {
  const [selectedBuild, setSelectedBuild] = useState<Build>(BUILDS[1]);

  return (
    <div className={`py-24 border-t transition-colors duration-200 overflow-hidden ${isDarkMode ? "bg-[#121212] border-white/5" : "bg-[#F4F4F5] border-black/5"}`}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
           <div className="animate-in fade-in slide-in-from-left duration-300">
             <span className="text-neon-blue font-mono text-[10px] uppercase tracking-[0.4em] mb-4 block">Simulation Protocol // FPS Engine</span>
             <h2 className={`text-4xl md:text-6xl font-black font-display uppercase italic tracking-tighter transition-colors ${isDarkMode ? "text-white" : "text-zinc-900"}`}>
                Battle-Ready <span className="text-neon-blue">Builds</span>
             </h2>
           </div>
           <div className="flex gap-4">
              {["Entry", "Mid", "High", "Ultra"].map(tier => (
                <button 
                  key={tier}
                  onClick={() => {
                    const b = BUILDS.find(x => x.tier === tier);
                    if (b) setSelectedBuild(b);
                  }}
                  className={`px-6 py-2 text-[10px] font-black uppercase tracking-widest border transition-all rounded-full ${selectedBuild.tier === tier ? "border-neon-blue text-neon-blue bg-neon-blue/10" : (isDarkMode ? "border-white/10 text-zinc-600 hover:text-white" : "border-black/10 text-zinc-400 hover:text-black")}`}
                >
                  {tier}
                </button>
              ))}
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
           {/* Visual Side */}
           <div className="relative group">
              <motion.div 
                key={selectedBuild.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`aspect-square md:aspect-video rounded-[3rem] overflow-hidden border relative transition-colors ${isDarkMode ? "border-white/5 bg-zinc-900 shadow-[0_0_50px_rgba(0,229,255,0.1)]" : "border-black/5 bg-white shadow-xl"}`}
              >
                 <img src={selectedBuild.image} className="w-full h-full object-cover grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-300" alt={selectedBuild.name} />
                 <div className={`absolute inset-0 bg-gradient-to-t via-transparent to-transparent ${isDarkMode ? "from-black" : "from-zinc-100"}`} />
                 
                 <div className="absolute bottom-10 left-10 p-8">
                    <div className="flex items-center gap-4 mb-4">
                       <span className="px-3 py-1 bg-neon-blue text-black text-[8px] font-black uppercase tracking-widest rounded-full">{selectedBuild.tier} TIER</span>
                       <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Logic Confirmed</span>
                    </div>
                    <h3 className={`text-4xl font-black italic uppercase tracking-tighter mb-2 ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{selectedBuild.name}</h3>
                    <div className="text-2xl font-mono text-neon-blue font-black">${selectedBuild.price.toLocaleString()}</div>
                 </div>
              </motion.div>
              
              {/* Floating Specs */}
              <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4 }}
                className={`absolute -top-6 -right-6 p-6 border rounded-2xl shadow-2xl z-20 hidden md:block transition-colors ${isDarkMode ? "bg-zinc-900 border-white/10" : "bg-white border-black/10 shadow-xl"}`}
              >
                  <div className="flex items-center gap-3 mb-3">
                     <Cpu className="w-4 h-4 text-neon-blue" />
                     <span className="text-[10px] font-bold text-white uppercase tracking-widest">{selectedBuild.cpu}</span>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                     <Activity className="w-4 h-4 text-neon-blue" />
                     <span className="text-[10px] font-bold text-white uppercase tracking-widest">{selectedBuild.gpu}</span>
                  </div>
                  <div className="flex items-center gap-3">
                     <Zap className="w-4 h-4 text-neon-blue" />
                     <span className="text-[10px] font-bold text-white uppercase tracking-widest">{selectedBuild.ram}</span>
                  </div>
              </motion.div>
           </div>

           {/* FPS Side */}
           <div className="space-y-8">
              <div className={`p-8 border rounded-[2.5rem] transition-colors ${isDarkMode ? "bg-zinc-900 border-white/5" : "bg-white border-black/5 shadow-md"}`}>
                 <div className="flex items-center justify-between mb-10">
                    <h4 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-500">FPS Metrics // 1440p High</h4>
                    <Monitor className="w-5 h-5 text-neon-blue" />
                 </div>

                 <div className="space-y-10">
                    {Object.entries(selectedBuild.fps).map(([game, fps]) => {
                      const percentage = ((fps as number) / 1000) * 100 * 3.5; // Scaled for visual
                      return (
                        <div key={game} className="space-y-4">
                           <div className="flex justify-between items-end">
                              <span className={`text-lg font-bold uppercase tracking-tighter italic ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{game}</span>
                              <div className="flex items-baseline gap-1">
                                 <span className="text-3xl font-black font-display text-neon-blue">{fps}</span>
                                 <span className="text-[10px] font-mono text-zinc-600 font-black uppercase tracking-widest">FPS</span>
                              </div>
                           </div>
                           <div className={`h-2 w-full rounded-full overflow-hidden ${isDarkMode ? "bg-black/40" : "bg-zinc-200"}`}>
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(percentage, 100)}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className="h-full bg-gradient-to-r from-neon-blue/40 to-neon-blue shadow-[0_0_20px_rgba(0,229,255,0.4)]" 
                              />
                           </div>
                        </div>
                      );
                    })}
                 </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                 <div className={`p-6 border rounded-3xl flex items-center gap-4 transition-colors ${isDarkMode ? "bg-zinc-900/50 border-white/5" : "bg-white border-black/5 shadow-sm"}`}>
                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                       <Star className="w-6 h-6 text-yellow-500" />
                    </div>
                    <div>
                       <div className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Expert Rating</div>
                       <div className={`text-sm font-bold uppercase tracking-tight ${isDarkMode ? "text-white" : "text-zinc-900"}`}>System Optimized</div>
                    </div>
                 </div>
                 <button className="p-6 bg-white hover:bg-neon-blue text-black transition-all rounded-3xl flex items-center justify-center gap-3 group active:scale-95">
                    <span className="text-[10px] font-black uppercase tracking-[0.3em]">Configure Unit</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                 </button>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default PCBuilder;
