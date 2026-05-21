import { motion, AnimatePresence } from 'motion/react';
import { X, Scale, Plus, Check } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  specs: string[];
  hardwareSpecs?: Record<string, string>;
  category: string;
  isNew?: boolean;
  isHot?: boolean;
  relatedIds?: string[];
  type?: string;
}

const ComparisonTool = ({ 
  isOpen, 
  onClose, 
  products, 
  removeFromComparison,
  isDarkMode
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  products: Product[],
  removeFromComparison: (id: string) => void,
  isDarkMode: boolean
}) => {
  if (!isOpen) return null;

  // Flatten all unique spec keys
  const allSpecKeys = Array.from(new Set(
    products.flatMap(p => Object.keys(p.hardwareSpecs || {}))
  ));

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-8 bg-black/95 backdrop-blur-xl overflow-x-auto"
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-7xl bg-zinc-950 border border-white/10 rounded-[3rem] flex flex-col shadow-2xl relative max-h-[90vh] overflow-hidden"
        >
          <div className="p-8 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-neon-blue/10 flex items-center justify-center border border-neon-blue/30 text-neon-blue rounded-2xl">
                 <Scale className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-white">Logic Comparison</h2>
                <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-1">Analyzing {products.length} Node Profiles</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-4 bg-zinc-900 text-zinc-500 hover:text-white rounded-full border border-white/5 transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-grow overflow-auto custom-scrollbar p-8">
            {products.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-20">
                 <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center mb-6">
                    <Plus className="w-10 h-10 text-zinc-700" />
                 </div>
                 <p className="text-zinc-500 font-mono text-xs uppercase tracking-widest">No nodes selected for comparison. Add items from the market.</p>
              </div>
            ) : (
              <div className="min-w-[800px]">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="p-4 w-1/4"></th>
                      {products.map(p => (
                        <th key={p.id} className="p-4 w-1/4">
                          <div className="relative group p-4 bg-zinc-900 border border-white/5 rounded-3xl text-left">
                             <button 
                               onClick={() => removeFromComparison(p.id)}
                               className="absolute -top-3 -right-3 w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-10"
                             >
                               <X className="w-4 h-4" />
                             </button>
                             <div className="aspect-square rounded-2xl overflow-hidden mb-4 bg-black">
                                <img src={p.image} className="w-full h-full object-cover grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all duration-500" alt={p.name} />
                             </div>
                             <div className="text-[10px] font-black text-neon-blue uppercase tracking-widest mb-1">{p.category}</div>
                             <div className="text-sm font-bold text-white uppercase tracking-tight mb-2 truncate">{p.name}</div>
                             <div className="text-xl font-black font-mono text-white">${p.price.toLocaleString()}</div>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="font-mono text-[10px] uppercase tracking-widest">
                    {/* Hardcoded system row */}
                    <tr className="border-b border-white/5">
                       <td className="p-6 text-zinc-500 font-bold">Node Integrity</td>
                       {products.map(p => (
                         <td key={p.id} className="p-6">
                           <div className="flex items-center gap-2 text-green-500">
                             <Check className="w-3 h-3" />
                             <span>Certified</span>
                           </div>
                         </td>
                       ))}
                    </tr>
                    {/* Dynamic hardware specs */}
                    {allSpecKeys.map(key => (
                      <tr key={key} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="p-6 text-zinc-500 font-bold">{key}</td>
                        {products.map(p => (
                          <td key={p.id} className="p-6 text-white font-black">
                            {p.hardwareSpecs?.[key] || "---"}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {/* Tags row */}
                    <tr>
                      <td className="p-6 text-zinc-500 font-bold">Protocol Tags</td>
                      {products.map(p => (
                        <td key={p.id} className="p-6">
                          <div className="flex flex-wrap gap-2">
                             {p.specs.slice(0, 3).map(s => (
                               <span key={s} className="px-2 py-1 bg-white/5 border border-white/5 text-[8px] text-zinc-400 rounded uppercase">{s}</span>
                             ))}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          <div className="p-8 bg-zinc-900/50 border-t border-white/5 flex justify-center">
             <button 
               onClick={onClose}
               className="px-12 py-5 bg-white text-black font-black uppercase tracking-[0.4em] text-[10px] rounded-2xl hover:bg-neon-blue transition-all active:scale-95 shadow-xl"
             >
                Return to Buffer
             </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ComparisonTool;
