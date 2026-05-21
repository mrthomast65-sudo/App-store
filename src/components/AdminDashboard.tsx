import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  BarChart3, 
  Settings, 
  Plus, 
  Search,
  ChevronRight,
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Zap,
  TrendingUp,
  Brain,
  ShoppingCart,
  Percent,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Upload,
  Image as ImageIcon,
  Save,
  Trash2
} from 'lucide-react';
import { Product } from '../data';
import { db } from '../lib/firebase';
import { collection, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import DOMPurify from 'dompurify';

const AdminDashboard = ({ isOpen, onClose, products, isDarkMode, user }: { isOpen: boolean, onClose: () => void, products: Product[], isDarkMode: boolean, user: any }) => {
  const [activeTab, setActiveTab] = useState("Analytics");
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryCategory, setInventoryCategory] = useState("All");
  const [showAddForm, setShowAddForm] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // New Product State
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: "",
    price: 0,
    category: "Computing",
    description: "",
    stock: 100,
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070",
    specs: {}
  });

  const handleUploadProduct = async () => {
    if (!newProduct.name || !newProduct.price) {
      alert("Main identifiers missing // الاسم والسعر مطلوبين");
      return;
    }

    setIsUploading(true);
    try {
      const productData = {
        ...newProduct,
        name: DOMPurify.sanitize(newProduct.name || ""),
        description: DOMPurify.sanitize(newProduct.description || ""),
        id: Math.random().toString(36).substr(2, 9),
        rating: 4.5,
        updatedAt: Date.now(),
        creatorId: user?.uid || "anonymous"
      };
      
      await addDoc(collection(db, "products"), productData);
      setShowAddForm(false);
      setNewProduct({
        name: "",
        price: 0,
        category: "Computing",
        description: "",
        stock: 100,
        image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=2070",
        specs: {}
      });
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setIsUploading(false);
    }
  };
  
  const generateAIDescription = async (product: Product) => {
    setIsGenerating(product.id);
    try {
      const response = await fetch('/api/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: product.name,
          category: product.category,
          specs: product.specs
        })
      });
      const data = await response.json();
      if (data.description) {
        // In a real app, we would update Firestore here
        alert(`Generated for ${product.name}: ${data.description}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(null);
    }
  };

  const navItems = [
    { icon: BarChart3, label: "Analytics // الإحصائيات" },
    { icon: Package, label: "Inventory // المخزون" },
    { icon: ShoppingCart, label: "Transmissions // الطلبات" },
    { icon: Users, label: "Nodes // العملاء" },
    { icon: Brain, label: "AI Logic // الذكاء الاصطناعي" },
    { icon: Settings, label: "Config // الإعدادات" },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-black/95 backdrop-blur-md"
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className={`w-full max-w-7xl h-full max-h-[90vh] border flex flex-col shadow-[0_0_100px_rgba(0,229,255,0.15)] overflow-hidden rounded-[2.5rem] transition-colors ${isDarkMode ? "bg-zinc-950 border-white/10" : "bg-white border-black/10"}`}
          >
        {/* Top Header */}
        <div className={`p-8 border-b flex items-center justify-between transition-colors ${isDarkMode ? "bg-zinc-950 border-white/5" : "bg-zinc-50 border-black/5"}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-neon-blue/10 flex items-center justify-center border border-neon-blue/30 text-neon-blue rounded-2xl shadow-[0_0_20px_rgba(0,229,255,0.2)]">
                <LayoutDashboard className="w-6 h-6" />
              </div>
              <div>
                <h1 className={`text-2xl font-black tracking-tighter uppercase italic leading-none transition-colors ${isDarkMode ? "text-white" : "text-zinc-900"}`}>Command Center</h1>
                <p className="text-[10px] font-mono text-neon-blue uppercase tracking-[0.4em] mt-2 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-neon-blue animate-pulse" />
                  Neural Operations System // v12.0.4
                </p>
              </div>
            </div>
          <button 
            onClick={onClose} 
            className={`p-4 transition-all rounded-full border group ${isDarkMode ? "text-zinc-500 hover:text-white hover:bg-white/5 border-white/5" : "text-zinc-400 hover:text-black hover:bg-black/5 border-black/5"}`}
          >
            <X className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>

        <div className="flex-grow flex overflow-hidden">
          {/* Sidebar */}
          <aside className="w-80 border-r border-white/5 hidden lg:flex flex-col p-8 gap-3 bg-zinc-950/50">
            <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.3em] mb-6 px-4">Directives // القائمة</div>
            {navItems.map((item) => (
              <button 
                key={item.label}
                onClick={() => setActiveTab(item.label.split(" // ")[0])}
                className={`flex items-center gap-4 px-6 py-4 text-[11px] font-black uppercase tracking-widest transition-all rounded-2xl ${
                  activeTab === item.label.split(" // ")[0]
                    ? "bg-neon-blue/10 text-neon-blue border border-neon-blue/20 shadow-[0_0_15px_rgba(0,229,255,0.05)]" 
                    : "text-zinc-500 hover:text-white hover:bg-white/5 shadow-none"
                }`}
              >
                <item.icon className={`w-4 h-4 ${activeTab === item.label ? "text-neon-blue" : "text-zinc-600"}`} />
                {item.label}
              </button>
            ))}
            
            <div className="mt-auto p-6 bg-zinc-900/40 border border-white/5 rounded-3xl">
               <div className="flex items-center gap-3 mb-4">
                 <div className="w-8 h-8 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-green-500" />
                 </div>
                 <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Global Status</span>
               </div>
               <p className="text-[9px] font-mono text-zinc-500 uppercase leading-relaxed tracking-tight">System health: 99.9% uptime. Current load: nominal.</p>
            </div>
          </aside>

          {/* Content Area */}
          <main className="flex-grow flex flex-col p-8 md:p-12 overflow-y-auto custom-scrollbar bg-black/40">
            {activeTab === "Analytics" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-10">
                   <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white">System Analytics // التحليلات</h2>
                   <div className="text-[10px] font-mono text-neon-blue border border-neon-blue/20 px-4 py-2 rounded-full uppercase tracking-widest">Live Flux Data</div>
                </div>
                
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                  {[
                    { label: "Cycle Revenue // الدخل", value: "$152,890", change: "+12.4%", up: true, trend: [10, 20, 15, 30, 25, 40] },
                    { label: "Node Engagement // العملاء", value: "8,904", change: "+4.1%", up: true, trend: [5, 10, 8, 15, 12, 18] },
                    { label: "Logic Depletions // طلبات", value: "12", valueStyle: "text-red-500", change: "-2.5%", up: false, trend: [40, 35, 30, 25, 20, 15] },
                  ].map((stat) => (
                    <div key={stat.label} className="p-8 bg-zinc-900 border border-white/5 hover:border-neon-blue/20 transition-all group rounded-[2rem] relative overflow-hidden">
                      <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-6 flex items-center justify-between">
                        {stat.label}
                        <div className={`flex items-center gap-1 text-[10px] font-black ${stat.up ? "text-neon-blue" : "text-red-500"}`}>
                           {stat.change}
                        </div>
                      </div>
                      <div className="flex items-end justify-between relative z-10">
                        <div className={`text-4xl font-black font-display tracking-tighter ${stat.valueStyle || "text-white"}`}>{stat.value}</div>
                        <div className="flex gap-1 items-end h-8">
                           {stat.trend.map((h, i) => (
                             <div key={i} className={`w-1 bg-neon-blue/40 rounded-full transition-all duration-500 group-hover:bg-neon-blue`} style={{ height: `${h}%` }} />
                           ))}
                        </div>
                      </div>
                      <div className="absolute top-0 right-0 w-32 h-32 bg-neon-blue/5 blur-[50px] -translate-y-1/2 translate-x-1/2 group-hover:bg-neon-blue/10 transition-all" />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                   <div className="p-10 bg-zinc-900 border border-white/5 rounded-[2.5rem]">
                      <h3 className="text-xl font-bold uppercase tracking-widest text-white mb-8 border-l-2 border-neon-blue pl-4">Sector Distribution</h3>
                      <div className="space-y-6">
                         {[
                           { name: "Computing", value: 45, color: "bg-neon-blue" },
                           { name: "Robotics", value: 25, color: "bg-white" },
                           { name: "Mobile", value: 20, color: "bg-zinc-600" },
                           { name: "Security", value: 10, color: "bg-red-500" },
                         ].map(item => (
                           <div key={item.name} className="space-y-3">
                              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                                 <span className="text-zinc-400">{item.name}</span>
                                 <span className="text-white">{item.value}%</span>
                              </div>
                              <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                                 <motion.div 
                                   initial={{ width: 0 }}
                                   whileInView={{ width: `${item.value}%` }}
                                   className={`h-full ${item.color} shadow-[0_0_10px_rgba(0,229,255,0.3)]`} 
                                 />
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>
                   <div className="p-10 bg-zinc-900 border border-white/5 rounded-[2.5rem] flex flex-col justify-center items-center text-center">
                      <Zap className="w-12 h-12 text-neon-blue mb-6 animate-pulse" />
                      <h3 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-4">Neural Optimizer</h3>
                      <p className="text-xs text-zinc-500 font-mono leading-relaxed mb-8 uppercase tracking-tight">The AI system has identified 4 potential bottlenecks in your supply logic. Initialize optimization protocol?</p>
                      <button className="px-10 py-5 bg-neon-blue text-black font-black text-[10px] uppercase tracking-[0.3em] rounded-2xl hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] transition-all active:scale-95">
                        Run Optimization
                      </button>
                   </div>
                </div>
              </div>
            )}

            {activeTab === "Inventory" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
                  <div>
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white mb-2">Package Registry // المخزون</h2>
                    <p className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">Managing {products.length} Neural Nodes in Inventory</p>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <div className="relative group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-neon-blue transition-colors" />
                      <input 
                        type="text"
                        placeholder="SEARCH NAME // ابحث عن الاسم..."
                        className="bg-zinc-900 border border-white/10 px-12 py-3 rounded-2xl text-[10px] font-mono text-white focus:outline-none focus:border-neon-blue transition-all uppercase w-64"
                        value={inventorySearch}
                        onChange={(e) => setInventorySearch(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <select 
                        value={inventoryCategory}
                        onChange={(e) => setInventoryCategory(e.target.value)}
                        className="bg-zinc-900 border border-white/10 px-6 py-3 rounded-2xl text-[10px] font-black p-4 uppercase tracking-widest text-zinc-400 focus:outline-none focus:border-neon-blue transition-all appearance-none cursor-pointer pr-12"
                      >
                        {["All", "Computing", "Robotics", "Mobile", "Audio", "Wearables", "Infrastructure"].map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-600">
                        <ChevronRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowAddForm(true)}
                      className="px-8 py-3 bg-neon-blue text-black text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center gap-3 hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      Add Node
                    </button>
                  </div>
                </div>

                {showAddForm && (
                  <div className="mb-12 p-8 bg-zinc-900 border border-neon-blue/20 rounded-[2.5rem] animate-in slide-in-from-top-4 duration-300">
                    <div className="flex justify-between items-center mb-10">
                       <h3 className="text-xl font-black italic uppercase tracking-tighter text-white">Initialize New Node // إضافة منتج</h3>
                       <button onClick={() => setShowAddForm(false)} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                       <div className="space-y-6">
                          <div className="space-y-2">
                             <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Node Identity (Name)</label>
                             <input 
                               value={newProduct.name}
                               onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                               placeholder="e.g. NEURAL CORE X1" 
                               className="w-full bg-black border border-white/5 p-4 rounded-xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" 
                             />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-2">
                                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Credits (Price)</label>
                                <input 
                                  type="number"
                                  value={newProduct.price}
                                  onChange={(e) => setNewProduct({...newProduct, price: Number(e.target.value)})}
                                  placeholder="0.00" 
                                  className="w-full bg-black border border-white/5 p-4 rounded-xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" 
                                />
                             </div>
                             <div className="space-y-2">
                                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Vector Stock</label>
                                <input 
                                  type="number"
                                  value={newProduct.stock}
                                  onChange={(e) => setNewProduct({...newProduct, stock: Number(e.target.value)})}
                                  placeholder="100" 
                                  className="w-full bg-black border border-white/5 p-4 rounded-xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" 
                                />
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Sector (Category)</label>
                             <select 
                               value={newProduct.category}
                               onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                               className="w-full bg-black border border-white/5 p-4 rounded-xl text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-neon-blue transition-all appearance-none"
                             >
                               {["Computing", "Robotics", "Mobile", "Audio", "Wearables", "Infrastructure"].map(cat => (
                                 <option key={cat} value={cat}>{cat}</option>
                               ))}
                             </select>
                          </div>
                          <div className="space-y-2">
                             <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Neural Synergy (Linked Nodes)</label>
                             <div className="flex flex-wrap gap-2 p-4 bg-black border border-white/5 rounded-xl min-h-[60px]">
                                {products.slice(0, 4).map(p => (
                                  <button 
                                    key={p.id}
                                    type="button"
                                    onClick={() => {
                                      const current = newProduct.relatedIds || [];
                                      const next = current.includes(p.id) ? current.filter(id => id !== p.id) : [...current, p.id];
                                      setNewProduct({...newProduct, relatedIds: next});
                                    }}
                                    className={`px-3 py-1 rounded-full text-[8px] font-black transition-all ${newProduct.relatedIds?.includes(p.id) ? "bg-neon-blue text-black" : "bg-white/5 text-zinc-500 hover:text-white"}`}
                                  >
                                    {p.name}
                                  </button>
                                ))}
                             </div>
                          </div>
                       </div>
                       
                       <div className="space-y-6">
                          <div className="space-y-2">
                             <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Neural Logic (Description)</label>
                             <textarea 
                               rows={4}
                               value={newProduct.description}
                               onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
                               placeholder="Enter product narrative..." 
                               className="w-full bg-black border border-white/5 p-4 rounded-xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all resize-none" 
                             />
                          </div>
                          <div className="space-y-2">
                             <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest ml-2">Image Matrix (URL)</label>
                             <div className="flex gap-4">
                                <input 
                                  value={newProduct.image}
                                  onChange={(e) => setNewProduct({...newProduct, image: e.target.value})}
                                  placeholder="https://..." 
                                  className="flex-grow bg-black border border-white/5 p-4 rounded-xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" 
                                />
                                <div className="w-14 h-14 bg-white/5 border border-white/10 rounded-xl overflow-hidden shrink-0">
                                   <img src={newProduct.image} className="w-full h-full object-cover grayscale opacity-50" />
                                </div>
                             </div>
                          </div>
                       </div>
                    </div>
                    
                    <div className="flex justify-end gap-4 pt-6 border-t border-white/5">
                       <button 
                         onClick={() => setShowAddForm(false)}
                         className="px-8 py-4 text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
                       >
                          Abort Initialization
                       </button>
                       <button 
                         onClick={handleUploadProduct}
                         disabled={isUploading}
                         className="px-10 py-4 bg-white text-black text-[10px] font-black uppercase tracking-[0.4em] rounded-xl flex items-center gap-3 hover:bg-neon-blue transition-all disabled:opacity-50"
                       >
                          {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          Commit to Vector
                       </button>
                    </div>
                  </div>
                )}

                <div className="border border-white/5 rounded-[2rem] overflow-hidden bg-zinc-900/50 backdrop-blur-sm">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-zinc-950/80 border-b border-white/10 font-mono text-zinc-500 uppercase tracking-widest">
                        <th className="p-6 font-bold">Node ID</th>
                        <th className="p-6 font-bold">Name // Page</th>
                        <th className="p-6 font-bold">Sector</th>
                        <th className="p-6 font-bold">Credits</th>
                        <th className="p-6 font-bold">Integrity</th>
                        <th className="p-6 font-bold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-transparent font-mono">
                      {products.filter(p => {
                        const matchesName = p.name.toLowerCase().includes(inventorySearch.toLowerCase());
                        const matchesCategory = inventoryCategory === "All" || p.category === inventoryCategory;
                        return matchesName && matchesCategory;
                      }).slice(0, 15).map((p) => (
                        <tr key={p.id} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors group">
                          <td className="p-6 font-black text-neon-blue/60 group-hover:text-neon-blue transition-colors">#{p.id}</td>
                          <td className="p-6">
                             <div className="flex flex-col gap-1">
                               <div className="text-white font-bold uppercase tracking-tight group-hover:translate-x-1 transition-transform">{p.name}</div>
                               <div className="text-[9px] text-zinc-500 truncate w-48">{p.description}</div>
                             </div>
                          </td>
                          <td className="p-6 text-zinc-400 font-bold uppercase tracking-widest text-[9px]">{p.category}</td>
                          <td className="p-6 text-white font-black">${p.price.toLocaleString()}</td>
                          <td className="p-6">
                            <div className="flex items-center gap-3">
                               <div className="w-24 h-1.5 bg-black/40 rounded-full overflow-hidden">
                                  <div className={`h-full ${p.stock && p.stock > 10 ? "bg-neon-blue" : "bg-red-500"} w-[80%]`} />
                               </div>
                               <span className={`text-[9px] font-bold ${p.stock && p.stock > 10 ? "text-neon-blue" : "text-red-500"}`}>{p.stock || 0}</span>
                            </div>
                          </td>
                          <td className="p-6 text-right">
                            <button className="p-2 text-zinc-600 hover:text-white transition-colors">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="p-6 bg-zinc-950/50 flex justify-center">
                    <button className="text-[10px] font-black uppercase tracking-[0.5em] text-zinc-600 hover:text-white transition-colors">Load Extended Registry //</button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "AI Logic" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-6 mb-12">
                   <div className="w-20 h-20 rounded-[2.5rem] bg-neon-blue/10 border border-neon-blue/20 flex items-center justify-center">
                      <Brain className="w-10 h-10 text-neon-blue" />
                   </div>
                   <div>
                      <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white leading-none mb-4">Neural Generator</h2>
                      <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest max-w-xl">Harness the power of Gemini to generate professional descriptions and metadata for your inventory nodes.</p>
                   </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                   <div className="lg:col-span-2 space-y-6">
                      <div className="p-10 bg-zinc-900 border border-white/5 rounded-[2.5rem]">
                        <h3 className="text-sm font-bold uppercase tracking-widest text-white mb-8 border-l-2 border-neon-blue pl-4">Pending Neural Links</h3>
                        <div className="space-y-4">
                           {products.filter(p => !p.description || p.description.length < 50).slice(0, 5).map(p => (
                             <div key={p.id} className="flex items-center justify-between p-6 bg-black/40 border border-white/5 rounded-2xl group hover:border-neon-blue/20 transition-all">
                                <div className="flex flex-col gap-1">
                                   <div className="text-[11px] font-black text-white uppercase tracking-wider">{p.name}</div>
                                   <div className="text-[8px] font-mono text-zinc-600 uppercase">Sector: {p.category} // Missing Logic</div>
                                </div>
                                <button 
                                  onClick={() => generateAIDescription(p)}
                                  disabled={isGenerating === p.id}
                                  className="px-6 py-2.5 bg-neon-blue/10 border border-neon-blue/30 text-neon-blue text-[9px] font-black uppercase tracking-widest rounded-xl hover:bg-neon-blue hover:text-black transition-all flex items-center gap-2"
                                >
                                  {isGenerating === p.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                                  {isGenerating === p.id ? "SYNCING..." : "GENERATE"}
                                </button>
                             </div>
                           ))}
                           {products.filter(p => !p.description || p.description.length < 50).length === 0 && (
                             <div className="py-20 flex flex-col items-center justify-center text-zinc-700 opacity-20 italic font-mono text-xs uppercase tracking-widest">
                               <CheckCircle2 className="w-12 h-12 mb-4" />
                               All nodes have complete neural links.
                             </div>
                           )}
                        </div>
                      </div>
                   </div>

                   <div className="space-y-8">
                      <div className="p-8 bg-zinc-900 border border-white/5 rounded-[2rem]">
                         <h4 className="text-[10px] font-bold text-white uppercase tracking-widest mb-6">Model Configuration</h4>
                         <div className="space-y-4">
                            <div className="p-4 bg-black/40 border border-neon-blue/20 rounded-xl">
                               <div className="text-[9px] font-black text-neon-blue uppercase mb-2">Active Engine</div>
                               <div className="text-[11px] font-bold text-white uppercase tracking-tighter">Gemini 1.5 Flash</div>
                            </div>
                            <div className="p-4 bg-black/40 border border-white/5 rounded-xl">
                               <div className="text-[9px] font-black text-zinc-500 uppercase mb-2">Tone Scale</div>
                               <div className="flex justify-between items-center text-[10px] font-bold uppercase">
                                  <span>Technical</span>
                                  <div className="h-1 w-20 bg-neon-blue rounded-full" />
                               </div>
                            </div>
                         </div>
                      </div>

                      <div className="p-8 bg-gradient-to-br from-neon-blue/10 to-transparent border border-neon-blue/20 rounded-[2rem]">
                         <AlertCircle className="w-8 h-8 text-neon-blue mb-4" />
                         <h4 className="text-[11px] font-black text-white uppercase tracking-tight mb-2">AI Ethics Protocol</h4>
                         <p className="text-[9px] font-mono text-zinc-500 uppercase leading-relaxed tracking-tight">AI generated content should be reviewed by an operator to ensure accuracy and sector compliance.</p>
                      </div>
                   </div>
                </div>
              </div>
            )}
            
            {activeTab === "Transmissions" && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col items-center justify-center py-40">
                  <ShoppingCart className="w-16 h-16 text-zinc-800 mb-6" />
                  <h2 className="text-2xl font-black italic uppercase tracking-tighter text-zinc-500 mb-2">Transmissions Pending</h2>
                  <p className="text-[10px] font-mono text-zinc-700 uppercase tracking-widest">No active orders found in the current cycle buffer.</p>
              </div>
            )}
          </main>
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AdminDashboard;
