import { motion, AnimatePresence } from "motion/react";
import { 
  ShoppingCart, 
  Search, 
  Menu, 
  X,
  ShieldCheck, 
  ChevronRight,
  Filter,
  Loader2,
  Settings2,
  TrendingUp,
  LayoutGrid,
  Heart,
  Sun,
  Moon,
  Star,
  RotateCcw,
  Zap,
  Scale,
  Bell,
  LogOut,
  CreditCard,
  Target,
  ArrowRight,
  CheckCircle2,
  Globe,
  Users,
  Plus,
  Minus,
  MessageSquare,
  History,
  MapPin,
  Phone,
  Mail,
  Clock,
  Bot,
  Sparkles,
  User as UserIcon
} from "lucide-react";
import React, { useState, useEffect, useRef, Suspense } from "react";
import AdminDashboard from "./components/AdminDashboard";
import PCBuilder from "./components/PCBuilder";
import ComparisonTool from "./components/ComparisonTool";
import NotificationContainer, { Notification } from "./components/Notifications";
import { handleCheckout } from "./lib/stripe";
import { PRODUCTS as STATIC_PRODUCTS, Product } from "./data";
import { auth, db } from "./lib/firebase";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { collection, onSnapshot, query, addDoc, updateDoc, doc, deleteDoc } from "firebase/firestore";

import DOMPurify from "dompurify";

// --- Types ---
interface CartItem extends Product {
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  cartId: string;
}

interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  timestamp: number;
}

// --- Specific Components ---

const LazySpecs = ({ specs, isDarkMode }: { specs: Record<string, string>, isDarkMode: boolean }) => {
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.1 });

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="min-h-[100px] mt-4">
      {isVisible ? (
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-px border rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300 transition-colors ${isDarkMode ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5 shadow-sm"}`}>
          {Object.entries(specs).map(([key, value]) => (
            <div key={key} className={`flex justify-between items-center py-4 px-6 transition-colors ${isDarkMode ? "bg-zinc-950/50 hover:bg-white/[0.02]" : "bg-white hover:bg-black/[0.01]"}`}>
              <span className={`text-[10px] font-mono uppercase tracking-widest ${isDarkMode ? "text-zinc-600" : "text-zinc-400"}`}>{key}</span>
              <span className="text-[11px] font-bold text-neon-blue uppercase tracking-tight">{value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
           <div className={`w-full h-12 animate-pulse rounded-xl ${isDarkMode ? "bg-zinc-900" : "bg-zinc-200"}`} />
           <div className={`w-full h-12 animate-pulse rounded-xl ${isDarkMode ? "bg-zinc-900" : "bg-zinc-200"}`} />
        </div>
      )}
    </div>
  );
};

const StarRating = ({ rating, isDarkMode, size = "sm" }: { rating: number, isDarkMode: boolean, size?: "sm" | "md" | "lg" }) => {
  const s = size === "sm" ? "w-3 h-3" : size === "md" ? "w-4 h-4" : "w-6 h-6";
  return (
    <div className="flex gap-1 group/stars">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star 
          key={star} 
          className={`${s} ${star <= Math.round(rating) ? "fill-yellow-400 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.4)]" : (isDarkMode ? "text-zinc-800" : "text-zinc-200")} transition-all duration-300 hover:scale-110`} 
        />
      ))}
    </div>
  );
};

// --- App Root ---
export default function App() {
  const [currentView, setCurrentView] = useState<"Products" | "Deals" | "PCBuilder" | "Cart" | "Login" | "Profile" | "Support">("Products");
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  
  // Sync wishlist with localStorage
  useEffect(() => {
    const saved = localStorage.getItem("neural_wishlist");
    if (saved) {
      try {
        setWishlist(JSON.parse(saved));
      } catch (e) {
        console.error("Wishlist sync failure", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("neural_wishlist", JSON.stringify(wishlist));
  }, [wishlist]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [comparisonList, setComparisonList] = useState<Product[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showInStockOnly, setShowInStockOnly] = useState(false);
  const [showLikedOnly, setShowLikedOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(10000);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [aiDescriptions, setAiDescriptions] = useState<Record<string, { text: string; tone: string; length: string }>>({});
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const [aiOptions, setAiOptions] = useState({ tone: "futuristic", length: "medium" });
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "assistant", content: string }[]>([]);
  const [isAssistantTyping, setIsAssistantTyping] = useState(false);
  const [assistantValue, setAssistantValue] = useState("");
  const [user, setUser] = useState<any>(null);

  const handleAssistantBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assistantValue.trim() || isAssistantTyping) return;

    const userMessage = assistantValue.trim();
    setAssistantValue("");
    setChatHistory(prev => [...prev, { role: "user", content: userMessage }]);
    setIsAssistantTyping(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage, history: chatHistory }),
      });
      const data = await response.json();
      if (data.response) {
        setChatHistory(prev => [...prev, { role: "assistant", content: data.response }]);
      }
    } catch (error) {
      console.error("Broadcast failed:", error);
    } finally {
      setIsAssistantTyping(false);
    }
  };
  const [products, setProducts] = useState<Product[]>(STATIC_PRODUCTS);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        addNotification({
          type: 'success',
          title: 'NEURAL LINK SYNCED',
          message: `Welcome back, ${u.displayName || 'Operator'}.`
        });
      }
    });

    const productsQuery = query(collection(db, "products"));
    const unsubscribeProducts = onSnapshot(productsQuery, (snapshot) => {
      const pData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      if (pData.length > 0) {
        setProducts(pData);
      }
      setIsFirebaseConnected(true);
      setIsLoading(false);
    }, (error) => {
      console.error("Firestore Error:", error);
      setIsFirebaseConnected(false);
      setIsLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProducts();
    };
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setCurrentView("Products");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const SkeletonCard = () => (
    <div className={`rounded-[2.5rem] p-8 aspect-square relative overflow-hidden group border transition-colors ${isDarkMode ? "bg-zinc-900/50 border-white/5" : "bg-white border-black/5 shadow-sm"}`}>
      <div className={`absolute inset-0 bg-gradient-to-tr animate-pulse ${isDarkMode ? "from-white/10 to-transparent" : "from-black/5 to-transparent"}`} />
      <div className="space-y-6 relative h-full flex flex-col justify-end">
        <div className={`h-4 w-1/3 rounded-full animate-pulse ${isDarkMode ? "bg-white/5" : "bg-black/5"}`} />
        <div className={`h-8 w-2/3 rounded-full animate-pulse ${isDarkMode ? "bg-white/10" : "bg-black/10"}`} />
        <div className="flex gap-2">
          <div className={`h-4 w-12 rounded-full animate-pulse ${isDarkMode ? "bg-white/5" : "bg-black/5"}`} />
          <div className={`h-4 w-12 rounded-full animate-pulse ${isDarkMode ? "bg-white/5" : "bg-black/5"}`} />
        </div>
      </div>
      <motion.div 
        className="absolute inset-0 bg-neon-blue/5"
        animate={{ opacity: [0.05, 0.15, 0.05] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <div className="absolute top-8 right-8 w-8 h-8 rounded-full border border-white/10 animate-spin" />
    </div>
  );

  const resetAIDescription = (productId: string) => {
    setAiDescriptions(prev => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    addNotification({
      type: 'info',
      title: 'NEURAL PURGE',
      message: 'AI generated data has been de-integrated.'
    });
  };

  const generateAIDescription = async (product: Product, options = aiOptions) => {
    const cached = aiDescriptions[product.id];
    if (cached && cached.tone === options.tone && cached.length === options.length) {
      setSelectedProduct(product);
      return;
    }

    setIsGenerating(product.id);
    try {
      const response = await fetch("/api/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: product.name,
          category: product.category,
          specs: product.specs,
          tone: options.tone,
          length: options.length
        }),
      });
      
      const data = await response.json();
      if (data.description) {
        setAiDescriptions(prev => ({ 
          ...prev, 
          [product.id]: { text: data.description, tone: options.tone, length: options.length } 
        }));
        setSelectedProduct(product);
        addNotification({ 
          type: 'success', 
          title: 'NEURAL UPLINK COMPLETE', 
          message: `AI Description generated with ${options.tone} tone and ${options.length} length.` 
        });
      }
    } catch (error) {
      console.error("AI Generation Error:", error);
      addNotification({ 
        type: 'warning', 
        title: 'UPLINK FAILURE', 
        message: "Failed to connect to Neural Gemini node." 
      });
    } finally {
      setIsGenerating(null);
    }
  };

  const addNotification = (notif: Omit<Notification, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    setNotifications(prev => [...prev, { ...notif, id }]);
  };

  const addToCart = (product: Product, quantity = 1, color?: string, size?: string) => {
    const cartId = `${product.id}-${color}-${size}`;
    setCart(prev => {
      const existing = prev.find(item => item.cartId === cartId);
      if (existing) {
        return prev.map(item => item.cartId === cartId ? { ...item, quantity: item.quantity + quantity } : item);
      }
      return [...prev, { ...product, quantity, selectedColor: color, selectedSize: size, cartId }];
    });
    addNotification({ type: 'cart', message: `${product.name} locked into buffer.`, title: 'ITEM ADDED' });
  };

  const toggleWishlist = (product: Product) => {
    setWishlist(prev => {
      const exists = prev.some(p => p.id === product.id);
      if (exists) {
        addNotification({ type: 'info', message: `${product.name} decoupled from favorites.` });
        return prev.filter(p => p.id !== product.id);
      }
      addNotification({ type: 'success', message: `${product.name} synced to neural favorites.` });
      return [...prev, product];
    });
  };

  const toggleComparison = (product: Product) => {
    setComparisonList(prev => {
      const exists = prev.some(p => p.id === product.id);
      if (exists) return prev.filter(p => p.id !== product.id);
      if (prev.length >= 4) {
        addNotification({ type: 'warning', message: "Comparison buffer full (MAX 4)." });
        return prev;
      }
      return [...prev, product];
    });
  };

  const addReview = (productId: string, rating: number, comment: string) => {
    const sanitizedComment = DOMPurify.sanitize(comment);
    const newReview: Review = {
      id: Math.random().toString(36).substr(2, 9),
      productId,
      userId: user?.uid || "User_77",
      userName: user?.displayName || "Neural_Operator",
      rating,
      comment: sanitizedComment,
      timestamp: Date.now()
    };
    setReviews(prev => [newReview, ...prev]);
    addNotification({ type: 'success', title: 'FEEDBACK LOGGED', message: 'Your neural review has been synchronized.' });
  };

  const VIEWS = ["Products", "Deals", "PCBuilder", "Profile", "Support"] as const;
  
  const handleNextView = () => {
    const currentIndex = VIEWS.indexOf(currentView as any);
    if (currentIndex === -1) return;
    const nextIndex = (currentIndex + 1) % VIEWS.length;
    setCurrentView(VIEWS[nextIndex]);
  };

  const handlePrevView = () => {
    const currentIndex = VIEWS.indexOf(currentView as any);
    if (currentIndex === -1) return;
    const prevIndex = (currentIndex - 1 + VIEWS.length) % VIEWS.length;
    setCurrentView(VIEWS[prevIndex]);
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black z-[1000] flex flex-col items-center justify-center">
         <div className="relative w-24 h-24 mb-6">
            <div className="absolute inset-0 border-2 border-neon-blue/20 rounded-full" />
            <motion.div 
               animate={{ rotate: 360 }}
               transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
               className="absolute inset-0 border-2 border-transparent border-t-neon-blue rounded-full"
            />
            <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-neon-blue w-8 h-8 animate-pulse" />
         </div>
         <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[10px] font-mono text-neon-blue uppercase tracking-[0.8em] font-black"
         >
            Neural Link Sequence // جاري التحميل
         </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 overflow-x-hidden ${isDarkMode ? "bg-[#121212] text-zinc-100" : "bg-[#F4F4F5] text-zinc-900"}`}>
      <NotificationContainer notifications={notifications} onRemove={(id) => setNotifications(prev => prev.filter(n => n.id !== id))} />
      
      {/* Navbar */}
      <nav className={`fixed top-0 left-0 w-full z-50 backdrop-blur-md border-b transition-colors duration-200 py-4 md:py-6 ${isDarkMode ? "bg-[#121212]/90 border-white/5" : "bg-[#F4F4F5]/90 border-black/5"}`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setCurrentView("Products")}>
            <div className={`p-2 rounded-xl transition-colors ${isDarkMode ? "bg-neon-blue/10" : "bg-neon-blue/5"}`}>
               <LayoutGrid className="text-neon-blue w-6 h-6 md:w-7 md:h-7" />
            </div>
            <span className={`font-display font-black text-xl md:text-2xl tracking-tighter italic uppercase transition-colors ${isDarkMode ? "text-white" : "text-zinc-900"}`}>Our Package</span>
          </div>

          <div className={`hidden lg:flex items-center gap-8 text-[11px] font-black uppercase tracking-[0.2em] transition-colors ${isDarkMode ? "text-zinc-500" : "text-zinc-400"}`}>
            {[
              { id: "Products", label: "Logic Market" },
              { id: "Deals", label: "Deals // العروض" },
              { id: "PCBuilder", label: "Arena // الحلبة" },
              { id: "Support", label: "Support // الدعم" },
              { id: "Profile", label: "Neural Identity" }
            ].map(view => (
              <button 
                key={view.id} 
                onClick={() => setCurrentView(view.id as any)}
                className={`transition-all relative group h-10 flex items-center ${currentView === view.id ? (isDarkMode ? "text-neon-blue shadow-[0_4px_0_-2px_#00E5FF]" : "text-neon-blue shadow-[0_4px_0_-2px_#00E5FF]") : (isDarkMode ? "hover:text-neon-blue" : "hover:text-neon-blue")}`}
              >
                {view.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 md:gap-4 order-last">
            {/* Google Cloud Status */}
            <div className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${isFirebaseConnected ? "border-green-500/20 bg-green-500/5 text-green-500" : "border-red-500/20 bg-red-500/5 text-red-500"}`}>
               <div className={`w-1.5 h-1.5 rounded-full ${isFirebaseConnected ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
               <span className="text-[9px] font-black uppercase tracking-widest">Google Cloud Live</span>
            </div>

            <button onClick={() => setIsDarkMode(!isDarkMode)} className={`p-2 rounded-xl transition-all ${isDarkMode ? "text-zinc-500 hover:text-neon-blue bg-white/5" : "text-zinc-400 hover:text-neon-blue bg-black/5"}`}>
               {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            
            <button onClick={() => setIsComparisonOpen(true)} className={`relative p-2 rounded-xl transition-all ${isDarkMode ? "text-zinc-500 hover:text-neon-blue bg-white/5" : "text-zinc-400 hover:text-neon-blue bg-black/5"}`}>
              <Scale className="w-5 h-5" />
              {comparisonList.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-neon-blue text-black text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {comparisonList.length}
                </span>
              )}
            </button>

            <button onClick={() => setCurrentView("Cart")} className={`relative p-2 rounded-xl transition-all ${isDarkMode ? "text-zinc-500 hover:text-neon-blue bg-white/5" : "text-zinc-400 hover:text-neon-blue bg-black/5"}`}>
              <ShoppingCart className="w-5 h-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-neon-blue text-black text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                  {cart.reduce((a, b) => a + b.quantity, 0)}
                </span>
              )}
            </button>

            <button onClick={() => setIsAdminOpen(true)} className={`p-2 rounded-xl transition-all hidden sm:flex ${isDarkMode ? "text-zinc-500 hover:text-white bg-white/5 border border-white/5" : "text-zinc-400 hover:text-zinc-900 bg-black/5 border border-black/5"}`}>
               <Settings2 className="w-5 h-5" />
            </button>

            <button 
               onClick={() => setCurrentView("Profile")}
               className={`relative p-2 rounded-xl transition-all ${isDarkMode ? "text-zinc-500 hover:text-neon-blue bg-white/5" : "text-zinc-400 hover:text-neon-blue bg-black/5"}`}
            >
              <Heart className={`w-5 h-5 ${wishlist.length > 0 ? "fill-neon-blue text-neon-blue" : ""}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-neon-blue text-black text-[8px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>
            
            <button onClick={() => setIsMobileMenuOpen(true)} className={`p-2.5 rounded-xl transition-all lg:hidden ${isDarkMode ? "bg-neon-blue text-black shadow-[0_0_15px_rgba(0,229,255,0.4)]" : "bg-neon-blue text-black shadow-[0_0_15px_rgba(0,229,255,0.2)]"}`}>
               <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-[80%] max-w-sm bg-zinc-950 border-l border-white/10 z-[70] p-10 flex flex-col"
            >
              <div className="flex justify-between items-center mb-20">
                 <div className="flex items-center gap-2">
                    <LayoutGrid className="text-neon-blue w-6 h-6" />
                    <span className="font-display font-black text-xl italic uppercase">Our Package</span>
                 </div>
                 <button onClick={() => setIsMobileMenuOpen(false)} className="p-3 bg-white/5 rounded-full">
                    <X className="w-5 h-5" />
                 </button>
              </div>
              <div className="flex flex-col gap-8">
                 {[
                   { id: "Products", label: "Logic Market" },
                   { id: "Deals", label: "Neural Offers" },
                   { id: "PCBuilder", label: "Arena" },
                   { id: "Profile", label: "My Profile // الحساب" },
                   { id: "Cart", label: "Neural Buffer // السلة" }
                 ].map(item => (
                   <button 
                     key={item.id} 
                     onClick={() => { setCurrentView(item.id as any); setIsMobileMenuOpen(false); }}
                     className="text-left py-4 text-2xl font-black italic uppercase tracking-tighter hover:text-neon-blue transition-colors group flex items-center justify-between"
                   >
                     {item.label}
                     <ChevronRight className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-all -translate-x-4 group-hover:translate-x-0" />
                   </button>
                 ))}
              </div>
              <div className="mt-auto pt-10 border-t border-white/5 space-y-6">
                 <button onClick={() => { setCurrentView("Login"); setIsMobileMenuOpen(false); }} className="w-full py-4 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-black transition-all">
                    Sync Neural Identity // Login
                 </button>
                 <div className="flex justify-center gap-8 text-zinc-600">
                    <Globe className="w-5 h-5" />
                    <Target className="w-5 h-5" />
                    <ShieldCheck className="w-5 h-5" />
                 </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <motion.main 
        className="pt-20 min-h-[calc(100vh-80px)]"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.2}
        onDragEnd={(_, info) => {
          if (info.offset.x > 100) handlePrevView();
          else if (info.offset.x < -100) handleNextView();
        }}
      >
        <AnimatePresence>
          {currentView === "Login" && (
            <motion.div key="login" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} className="min-h-[80vh] flex items-center justify-center p-6">
               <div className="w-full max-w-md p-12 bg-zinc-950 border border-white/10 rounded-[3rem] shadow-[0_0_100px_rgba(0,229,255,0.1)] relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-blue/40 via-neon-blue to-neon-blue/40" />
                  <div className="text-center mb-12">
                     <div className="w-16 h-16 bg-neon-blue/10 border border-neon-blue/30 rounded-3xl flex items-center justify-center mx-auto mb-6 text-neon-blue shadow-[0_0_20px_rgba(0,229,255,0.2)]">
                        <ShieldCheck className="w-8 h-8" />
                     </div>
                     <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white mb-2 underline decoration-neon-blue decoration-4 underline-offset-8">Identity Sync</h2>
                     <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-4">Protocol: AES-256 Multi-Factor Neural Uplink</p>
                  </div>
                  
                  <div className="space-y-6">
                     <div className="space-y-2">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] ml-2">Neural Email</label>
                        <input type="email" placeholder="OPERATOR@OURPACKAGE.NET" className="w-full bg-black border border-white/5 p-5 rounded-2xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] ml-2">Access Key</label>
                        <input type="password" placeholder="••••••••" className="w-full bg-black border border-white/5 p-5 rounded-2xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" />
                     </div>
                     <button className="w-full py-6 bg-white text-black font-black uppercase tracking-[0.4em] text-[10px] rounded-2xl hover:bg-neon-blue transition-all active:scale-95 shadow-xl mt-4">
                        Initialize Sync
                     </button>
                     <div className="flex flex-col gap-4 text-center">
                        <button className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest hover:text-white transition-colors">Forgot Access Code? // استرجاع</button>
                        <div className="flex items-center gap-4 py-2 opacity-20">
                           <div className="h-px flex-grow bg-white/20" />
                           <span className="text-[8px] font-mono uppercase">OR</span>
                           <div className="h-px flex-grow bg-white/20" />
                        </div>
                        <button className="text-[9px] font-bold text-neon-blue uppercase tracking-widest border border-neon-blue/20 py-4 rounded-xl hover:bg-neon-blue/5 transition-all">Establish New Node // تسجيل</button>
                     </div>
                  </div>
               </div>
            </motion.div>
          )}

          {currentView === "Profile" && (
            <motion.div 
              key="profile" 
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -20 }} 
              className="p-6 md:p-12 max-w-[1200px] mx-auto"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                {/* Profile Header Card */}
                <div className={`lg:col-span-3 p-12 rounded-[3.5rem] border relative overflow-hidden flex flex-col md:flex-row items-center gap-10 transition-colors ${isDarkMode ? "bg-zinc-900/50 border-white/5" : "bg-white border-black/5 shadow-xl"}`}>
                  <div className="w-40 h-40 rounded-[2.5rem] bg-neon-blue/10 border-2 border-neon-blue/30 flex items-center justify-center relative group">
                    <UserIcon className="w-20 h-20 text-neon-blue" />
                    <div className="absolute inset-0 bg-neon-blue/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem] flex items-center justify-center">
                      <Settings2 className="w-8 h-8 text-white cursor-pointer" />
                    </div>
                  </div>
                  <div className="text-center md:text-left">
                    <h2 className="text-5xl font-black italic uppercase tracking-tighter mb-2 underline decoration-neon-blue decoration-4 underline-offset-8">Neural Identity // User_77</h2>
                    <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-6">Status: Synchronized with Matrix // Premium Access</p>
                    <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                      <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-3">
                         <Zap className="w-4 h-4 text-neon-blue" />
                         <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">XP Level: 85</span>
                      </div>
                      <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-3">
                         <ShoppingCart className="w-4 h-4 text-neon-blue" />
                         <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Buffer Size: {cart.length}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Left Column: Stats & Actions */}
                <div className="space-y-6">
                  <div className={`p-8 rounded-[2.5rem] border transition-colors ${isDarkMode ? "bg-zinc-950 border-white/5" : "bg-zinc-50 border-black/5"}`}>
                    <h3 className="text-sm font-black italic uppercase tracking-widest mb-8 flex items-center gap-3">
                      <LayoutGrid className="w-4 h-4 text-neon-blue" />
                      Neural Navigation
                    </h3>
                    <div className="space-y-2">
                       {[
                         { icon: ShoppingCart, label: "Neural Buffer", count: cart.length, view: "Cart" },
                         { icon: Heart, label: "Neural Favorites", count: wishlist.length, action: () => {} },
                         { icon: MessageSquare, label: "Neural Reviews", count: reviews.length, action: () => {} },
                         { icon: History, label: "Order Matrix", count: 0, action: () => {} }
                       ].map((item, idx) => (
                         <button 
                           key={idx} 
                           onClick={() => item.view ? setCurrentView(item.view as any) : item.action()}
                           className={`w-full p-4 rounded-xl border flex items-center justify-between transition-all group ${isDarkMode ? "bg-white/5 border-white/5 hover:border-neon-blue/30" : "bg-white border-black/5 hover:border-neon-blue/30 shadow-sm"}`}
                         >
                            <div className="flex items-center gap-4">
                               <item.icon className="w-4 h-4 text-neon-blue" />
                               <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
                            </div>
                            <span className="text-[10px] font-mono text-zinc-500">{item.count}</span>
                         </button>
                       ))}
                    </div>
                  </div>

                  <button className="w-full py-6 bg-red-500/10 border border-red-500/30 text-red-500 text-[10px] font-black uppercase tracking-[0.4em] rounded-[2rem] hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-3">
                     <LogOut className="w-4 h-4" />
                     Sever Connection // Logout
                  </button>
                </div>

                {/* Right Column: Wishlist Preview */}
                <div className="lg:col-span-2 space-y-6">
                   <div className={`p-8 rounded-[2.5rem] border transition-colors ${isDarkMode ? "bg-zinc-950 border-white/5" : "bg-zinc-50 border-black/5"}`}>
                      <div className="flex items-center justify-between mb-8">
                        <h3 className="text-sm font-black italic uppercase tracking-widest flex items-center gap-3">
                          <Heart className="w-4 h-4 text-neon-blue" />
                          Neural Favorites
                        </h3>
                        {wishlist.length > 0 && <button className="text-[9px] font-bold text-neon-blue uppercase tracking-widest">Clear favorites</button>}
                      </div>

                      {wishlist.length === 0 ? (
                        <div className="py-20 text-center">
                          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 text-zinc-700">
                             <Heart className="w-8 h-8" />
                          </div>
                          <p className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">Favorites buffer is empty // فارغ</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           {wishlist.map(product => (
                             <div key={product.id} className={`p-4 rounded-2xl border flex gap-4 transition-colors ${isDarkMode ? "bg-white/5 border-white/5 hover:border-neon-blue/30" : "bg-white border-black/5 hover:shadow-lg"}`}>
                                <div className="w-20 h-20 rounded-xl overflow-hidden bg-black/5 shrink-0">
                                   <img src={product.image} className="w-full h-full object-cover grayscale opacity-50 transition-all hover:grayscale-0 hover:opacity-100" />
                                </div>
                                <div className="flex flex-col justify-center gap-1">
                                   <p className="text-[10px] font-black uppercase tracking-widest leading-none">{product.name}</p>
                                   <p className="text-neon-blue font-mono text-[9px]">{product.price.toLocaleString()} Credits</p>
                                   <button 
                                     onClick={() => addToCart(product)}
                                     className="mt-2 text-[8px] font-black uppercase tracking-widest text-zinc-500 hover:text-neon-blue transition-colors text-left"
                                   >
                                     Deploy to cart
                                   </button>
                                </div>
                             </div>
                           ))}
                        </div>
                      )}
                   </div>

                   {/* Reviews Section */}
                   <div className={`p-8 rounded-[2.5rem] border transition-colors ${isDarkMode ? "bg-zinc-950 border-white/5" : "bg-zinc-50 border-black/5"}`}>
                      <h3 className="text-sm font-black italic uppercase tracking-widest mb-8 flex items-center gap-3">
                        <MessageSquare className="w-4 h-4 text-neon-blue" />
                        My Neural Reviews
                      </h3>
                      {reviews.length === 0 ? (
                        <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-[2rem]">
                          <p className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">No review logs detected // لا يوجد مراجعات</p>
                          <button onClick={() => setCurrentView("Products")} className="mt-6 text-[9px] font-black text-neon-blue uppercase tracking-widest underline decoration-2 underline-offset-4 pointer-events-auto">Browse Units to Review</button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                           {reviews.map(review => (
                             <div key={review.id} className={`p-6 rounded-2xl border ${isDarkMode ? "bg-white/5 border-white/5" : "bg-white border-black/5 shadow-sm"}`}>
                                <div className="flex items-center justify-between mb-4">
                                   <StarRating rating={review.rating} isDarkMode={isDarkMode} />
                                   <span className="text-[9px] font-mono text-zinc-600">{new Date(review.timestamp).toLocaleDateString()}</span>
                                </div>
                                <p className="text-xs text-zinc-400 mb-2 italic">"{review.comment}"</p>
                                <p className="text-[9px] font-black uppercase tracking-widest text-neon-blue">Product: {products.find(p => p.id === review.productId)?.name || "Unknown Unit"}</p>
                             </div>
                           ))}
                        </div>
                      )}
                   </div>
                </div>
              </div>
            </motion.div>
          )}

          {currentView === "Support" && (
            <motion.div 
              key="support" 
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }} 
              exit={{ opacity: 0, x: -20 }} 
              className="p-6 md:p-12 max-w-[1000px] mx-auto"
            >
              <div className={`p-12 rounded-[3.5rem] border relative overflow-hidden transition-colors ${isDarkMode ? "bg-zinc-900/50 border-white/5" : "bg-white border-black/5 shadow-xl"}`}>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-blue/40 via-neon-blue to-neon-blue/40" />
                
                <div className="text-center mb-16">
                  <div className="w-20 h-20 bg-neon-blue/10 border border-neon-blue/30 rounded-[2rem] flex items-center justify-center mx-auto mb-8 text-neon-blue shadow-[0_0_20px_rgba(0,229,255,0.2)]">
                    <MessageSquare className="w-10 h-10" />
                  </div>
                  <h2 className="text-5xl font-black italic uppercase tracking-tighter text-white mb-4 underline decoration-neon-blue decoration-4 underline-offset-8">Neural Support // خدمة العملاء</h2>
                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-6">Protocol: Priority Assistance Uplink</p>
                  <p className="text-neon-blue font-black text-sm mt-4 italic">سيتم الرد عليك خلال ٢ يوم // Response within 2 cycles</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <div>
                      <h3 className="text-sm font-black italic uppercase tracking-widest mb-6 flex items-center gap-3">
                        <Target className="w-4 h-4 text-neon-blue" />
                        Quick Transmission
                      </h3>
                      <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); addNotification({ type: 'success', title: 'TRANSMISSION SENT', message: 'Your message has been uploaded to the neural support grid.' }); }}>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] ml-2">Identifying Name</label>
                          <input type="text" placeholder="OPERATOR NAME" className="w-full bg-black/40 border border-white/5 p-5 rounded-2xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" required />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] ml-2">Communication Node (Email)</label>
                          <input type="email" placeholder="NODE@OURPACKAGE.NET" className="w-full bg-black/40 border border-white/5 p-5 rounded-2xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all" required />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] ml-2">Neural Inquiry</label>
                          <textarea placeholder="DESCRIBE THE SYSTEM ANOMALY..." className="w-full bg-black/40 border border-white/5 p-5 rounded-2xl text-xs font-mono focus:outline-none focus:border-neon-blue transition-all min-h-[150px] resize-none" required />
                        </div>
                        <button type="submit" className="w-full py-6 bg-white text-black font-black uppercase tracking-[0.4em] text-[10px] rounded-2xl hover:bg-neon-blue transition-all active:scale-95 shadow-xl">
                          Broadcast Message
                        </button>
                      </form>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <h3 className="text-sm font-black italic uppercase tracking-widest mb-6 flex items-center gap-3">
                      <Globe className="w-4 h-4 text-neon-blue" />
                      Global Directives
                    </h3>
                    <div className="space-y-4">
                      {[
                        { label: "Neural HQ", value: "Dubai Silicon Oasis, UAE", icon: MapPin },
                        { label: "Emergency Comms", value: "+971 50 123 4567", icon: Phone },
                        { label: "Direct Uplink", value: "ops@ourpackage.net", icon: Mail },
                        { label: "Active Hours", value: "08:00 - 22:00 GMT+4", icon: Clock }
                      ].map((item, idx) => (
                        <div key={idx} className={`p-6 rounded-2xl border flex items-center gap-6 transition-all ${isDarkMode ? "bg-white/5 border-white/5 hover:bg-white/10" : "bg-black/5 border-black/5 hover:bg-black/10"}`}>
                          <div className="w-12 h-12 bg-neon-blue/10 rounded-xl flex items-center justify-center text-neon-blue shrink-0">
                            <item.icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">{item.label}</p>
                            <p className="text-xs font-bold text-white tracking-tight">{item.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div className={`mt-8 p-8 rounded-[2rem] border transition-all ${isDarkMode ? "bg-neon-blue/5 border-neon-blue/20" : "bg-neon-blue/5 border-neon-blue/20"}`}>
                       <div className="flex items-center gap-4 mb-4">
                          <CheckCircle2 className="text-neon-blue w-6 h-6" />
                          <h4 className="text-xs font-black uppercase tracking-widest text-neon-blue">Neural Guarantee</h4>
                       </div>
                       <p className="text-[10px] font-mono text-zinc-400 leading-relaxed uppercase">Every transmission is logged and verified by our support core. We guarantee a human-in-the-loop response within 48 standard operating hours.</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Main Views Container */}
          {currentView === "Products" && (
            <motion.div key="products" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="p-6 md:p-12 max-w-[1600px] mx-auto">
                <div className={`mb-20 text-center relative py-24 rounded-[4rem] border overflow-hidden transition-all duration-300 ${isDarkMode ? "bg-zinc-900/10 border-white/10" : "bg-white/10 border-black/10 shadow-2xl"}`}>
                   <div className="absolute inset-0 -z-20">
                      <img src="/src/assets/images/universal_hub_bg_1779090347596.png" className="w-full h-full object-cover opacity-40 grayscale-[0.5]" alt="Neural Network Background" />
                   </div>
                   <div className={`absolute inset-0 -z-10 backdrop-blur-3xl ${isDarkMode ? "bg-black/60" : "bg-white/40"}`} />
                   <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/20 -z-10" />
                   
                   <motion.div 
                     initial={{ opacity: 0, scale: 0.9 }}
                     animate={{ opacity: 1, scale: 1 }}
                     className="px-6 py-2 bg-white/5 border border-white/10 text-neon-blue text-[10px] font-black tracking-[0.5em] uppercase mb-8 inline-flex items-center gap-3 rounded-full backdrop-blur-sm shadow-xl"
                   >
                     <Zap className="w-4 h-4 animate-pulse" />
                     Neural Network Established
                   </motion.div>
                   <h1 className="text-6xl md:text-[10rem] font-black italic uppercase tracking-tighter mb-4 leading-none">
                     Logic <span className="text-neon-blue">Market</span>
                   </h1>
                   <p className="text-[12px] font-mono text-zinc-500 uppercase tracking-[0.6em] mb-12">Universal Hub // الحلبة</p>
                </div>

                {/* Features Highlights */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-20">
                   {[
                     { icon: Zap, label: "Neural Sync", desc: "AI-enhanced product descriptions", color: "text-neon-blue" },
                     { icon: ShieldCheck, label: "Safe Payload", desc: "256-bit AES encrypted shopping", color: "text-green-500" },
                     { icon: Clock, label: "Fast Uplink", desc: "Response within 2 cycles", color: "text-red-500" },
                     { icon: LayoutGrid, label: "The Arena", desc: "Advanced combat PC builder", color: "text-yellow-500" }
                   ].map((feature, idx) => (
                     <motion.div 
                       key={idx}
                       whileHover={{ y: -5, scale: 1.02 }}
                       className={`p-8 rounded-[2.5rem] border transition-all ${isDarkMode ? "bg-zinc-900/50 border-white/5 hover:border-white/20" : "bg-white border-black/5 hover:border-black/10 shadow-xl"}`}
                     >
                        <div className={`w-12 h-12 rounded-2xl bg-black/40 flex items-center justify-center mb-6 shadow-inner ${feature.color}`}>
                           <feature.icon className="w-6 h-6" />
                        </div>
                        <h4 className="text-[12px] font-black uppercase tracking-widest mb-2">{feature.label}</h4>
                        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-tight leading-relaxed">{feature.desc}</p>
                     </motion.div>
                   ))}
                </div>

                <div className="flex flex-col gap-12">
                   <div className="flex-grow">
                      <div className="mb-12">
                         <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] mb-6 font-mono transition-colors ${isDarkMode ? "text-zinc-600" : "text-zinc-400"}`}>Sector Navigation // الأقسام</h4>
                         <div className="flex flex-row overflow-x-auto overflow-y-hidden gap-4 pb-6 no-scrollbar -mx-2 px-2 snap-x">
                             {["All", "Computing", "Mobile", "Infrastructure", "Robotics", "Gadgets", "Audio", "Wearables"].map(cat => (
                               <button 
                                 key={cat} 
                                 onClick={() => setSelectedCategory(cat)}
                                 className={`relative flex-shrink-0 px-8 py-4 snap-start text-[10px] uppercase font-black tracking-[0.2em] rounded-2xl transition-all border ${selectedCategory === cat ? (isDarkMode ? "bg-white/5 text-white border-white/10" : "bg-black/5 text-black border-black/10") : (isDarkMode ? "text-zinc-600 border-transparent hover:text-white hover:bg-white/5" : "text-zinc-400 border-transparent hover:text-black hover:bg-black/5")}`}
                               >
                                 <span className="relative z-10">{cat}</span>
                                 {selectedCategory === cat && (
                                   <motion.div 
                                     layoutId="cat-indicator"
                                     className="absolute -bottom-1 inset-x-6 h-0.5 bg-neon-blue shadow-[0_0_15px_rgba(0,229,255,0.8)]"
                                     transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                   />
                                 )}
                               </button>
                             ))}
                          </div>
                       </div>
                       
                       <div className={`flex flex-col md:flex-row items-center justify-between gap-8 mb-6 pb-6 border-b transition-colors duration-200 ${isDarkMode ? "border-white/5" : "border-black/5"}`}>
                          <div className={`text-[10px] font-mono uppercase tracking-widest transition-colors ${isDarkMode ? "text-zinc-600" : "text-zinc-400"}`}>
                             Found <span className="text-neon-blue font-bold">{products.filter(p => (selectedCategory === "All" || p.category === selectedCategory) && p.name.toLowerCase().includes(searchQuery.toLowerCase()) && (!showInStockOnly || p.stock > 0) && p.price <= maxPrice).length}</span> Units in Vector
                          </div>
                          <div className={`relative group/search w-full md:w-96 transition-all duration-300 ${searchQuery ? "md:w-[450px]" : ""}`}>
                             <div className={`absolute inset-0 bg-neon-blue/20 blur-2xl opacity-0 transition-opacity duration-300 group-focus-within/search:opacity-100 -z-10`} />
                             <input 
                                type="text" 
                                placeholder="LOCATE UNIT // ابحث..."
                                className={`w-full border px-12 py-4 rounded-2xl text-[10px] font-mono tracking-widest focus:outline-none transition-all ${isDarkMode ? "bg-zinc-900/80 border-white/10 text-white focus:border-neon-blue/50 focus:bg-black" : "bg-white border-black/10 text-zinc-900 focus:border-neon-blue/50 focus:shadow-xl"}`}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(DOMPurify.sanitize(e.target.value))}
                             />
                             <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within/search:text-neon-blue transition-colors">
                                <Search className="w-4 h-4" />
                             </div>
                             {searchQuery && (
                               <button 
                                 onClick={() => setSearchQuery("")}
                                 className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                               >
                                 <X className="w-4 h-4" />
                               </button>
                             )}
                          </div>
                       </div>

                       {/* Google Activation Banner */}
                       {!user && (
                         <motion.div 
                           initial={{ opacity: 0, y: 10 }}
                           animate={{ opacity: 1, y: 0 }}
                           className={`mb-12 p-8 rounded-[2.5rem] border flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden transition-all ${isDarkMode ? "bg-zinc-900/50 border-neon-blue/20" : "bg-white border-neon-blue/20 shadow-xl"}`}
                         >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-neon-blue/5 blur-[80px] -z-10" />
                            <div className="flex items-center gap-6">
                               <div className="w-16 h-16 bg-neon-blue/10 rounded-2xl flex items-center justify-center border border-neon-blue/30 text-neon-blue">
                                  <ShieldCheck className="w-8 h-8" />
                               </div>
                               <div>
                                  <h3 className="text-xl font-black italic uppercase tracking-tighter mb-1">Activate Real Commerce</h3>
                                  <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest leading-relaxed">Login with Google to upload your own products, track transmissions, and unlock the Neural Builder.</p>
                               </div>
                            </div>
                            <button 
                              onClick={login}
                              className="px-10 py-5 bg-neon-blue text-black font-black text-[10px] uppercase tracking-[0.4em] rounded-2xl hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] transition-all active:scale-95 whitespace-nowrap"
                            >
                               Initialize Google Uplink
                            </button>
                         </motion.div>
                       )}

                       {/* Advanced Filters */}
                       <div className={`flex flex-wrap items-center gap-6 mb-12 p-6 rounded-3xl border transition-all ${isDarkMode ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5"}`}>
                          <div className="flex items-center gap-4">
                             <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? "text-zinc-500" : "text-zinc-400"}`}>Price Range</span>
                             <div className="flex items-center gap-3">
                                <span className="text-[10px] font-mono text-neon-blue">$0</span>
                                <input 
                                  type="range" 
                                  min="0" 
                                  max="10000" 
                                  step="100"
                                  value={maxPrice}
                                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                                  className={`w-32 md:w-48 h-1 rounded-full appearance-none cursor-pointer accent-neon-blue ${isDarkMode ? "bg-white/10" : "bg-black/10"}`}
                                />
                                <span className="text-[10px] font-mono text-neon-blue">${maxPrice.toLocaleString()}</span>
                             </div>
                          </div>
                          
                          <div className="h-6 w-px bg-white/10 hidden md:block" />
                          
                          <button 
                            onClick={() => setShowInStockOnly(!showInStockOnly)}
                            className={`flex items-center gap-3 px-6 py-3 rounded-xl border transition-all ${showInStockOnly ? (isDarkMode ? "bg-neon-blue/10 border-neon-blue text-neon-blue shadow-[0_0_15px_rgba(0,229,255,0.2)]" : "bg-neon-blue/10 border-neon-blue text-neon-blue shadow-[0_0_15px_rgba(0,229,255,0.1)]") : (isDarkMode ? "bg-white/5 border-white/5 text-zinc-600 hover:text-white" : "bg-black/5 border-black/5 text-zinc-400 hover:text-black")}`}
                          >
                             <div className={`w-3 h-3 rounded-full border transition-all ${showInStockOnly ? "bg-neon-blue border-neon-blue" : "border-zinc-700"}`} />
                             <span className="text-[10px] font-black uppercase tracking-widest">In Stock Only</span>
                          </button>

                          <button 
                            onClick={() => setShowLikedOnly(!showLikedOnly)}
                            className={`flex items-center gap-3 px-6 py-3 rounded-xl border transition-all ${showLikedOnly ? (isDarkMode ? "bg-red-500/10 border-red-500 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]" : "bg-red-500/10 border-red-500 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.1)]") : (isDarkMode ? "bg-white/5 border-white/5 text-zinc-600 hover:text-white" : "bg-black/5 border-black/5 text-zinc-400 hover:text-black")}`}
                          >
                             <Heart className={`w-3 h-3 transition-all ${showLikedOnly ? "fill-red-500 text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" : "text-zinc-700"}`} />
                             <span className="text-[10px] font-black uppercase tracking-widest">Liked Only</span>
                          </button>
                          
                          {(maxPrice < 10000 || showInStockOnly || showLikedOnly) && (
                            <button 
                              onClick={() => { setMaxPrice(10000); setShowInStockOnly(false); setShowLikedOnly(false); }}
                              className="text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:text-red-500 transition-colors"
                            >
                               Reset Pulse
                            </button>
                          )}
                       </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 md:gap-6">
                         {isLoading ? (
                           Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)
                         ) : (
                           products.filter(p => 
                             (selectedCategory === "All" || p.category === selectedCategory) && 
                             p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
                             (!showInStockOnly || p.stock > 0) &&
                             (!showLikedOnly || wishlist.some(w => w.id === p.id)) &&
                             p.price <= maxPrice
                           ).map((p, idx) => (
                              <motion.div
                                key={p.id}
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5, delay: idx * 0.05 }}
                              >
                                <ProductCard 
                                  isDarkMode={isDarkMode}
                                  product={p} 
                                  onView={(prod) => setSelectedProduct(prod)} 
                                  addToCart={addToCart} 
                                  onWishlist={toggleWishlist} 
                                  isWishlisted={wishlist.some(x => x.id === p.id)} 
                                  onCompare={toggleComparison} 
                                  isComparing={comparisonList.some(x => x.id === p.id)} 
                                  onGenerateAI={generateAIDescription}
                                  isGenerating={isGenerating === p.id}
                                />
                              </motion.div>
                           ))
                         )}
                      </div>
                   </div>
                </div>
            </motion.div>
          )}

          {currentView === "Deals" && (
             <motion.div key="deals" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-12 max-w-[1600px] mx-auto">
                <div className="mb-20 text-center">
                   <h2 className="text-6xl md:text-8xl font-black italic uppercase tracking-tighter mb-8 italic">Daily <span className="text-red-500">Bleed</span></h2>
                   <p className="text-[11px] font-mono text-zinc-500 uppercase tracking-[0.5em]">Temporary protocol failures leading to price drops.</p>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 md:gap-6">
                   {isLoading ? (
                      Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)
                   ) : (
                     products.filter(p => p.originalPrice).map((p, idx) => (
                       <motion.div
                         key={p.id}
                         initial={{ opacity: 0, y: 30 }}
                         animate={{ opacity: 1, y: 0 }}
                         transition={{ duration: 0.5, delay: idx * 0.05 }}
                       >
                        <ProductCard 
                          isDarkMode={isDarkMode}
                          product={p} 
                          onView={setSelectedProduct} 
                          addToCart={addToCart} 
                          onWishlist={toggleWishlist} 
                          isWishlisted={wishlist.some(x => x.id === p.id)} 
                          onCompare={toggleComparison} 
                          isComparing={comparisonList.some(x => x.id === p.id)} 
                          onGenerateAI={generateAIDescription}
                          isGenerating={isGenerating === p.id}
                        />
                       </motion.div>
                     ))
                   )}
                </div>
             </motion.div>
          )}

          {currentView === "PCBuilder" && <PCBuilder isDarkMode={isDarkMode} />}

          {currentView === "Cart" && (
            <motion.div key="cart" className="p-6 md:p-12 max-w-5xl mx-auto">
               <h2 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter mb-16">Neural Buffer // سلتك</h2>
               {cart.length === 0 ? (
                 <div className="py-40 text-center">
                    <div className="w-24 h-24 bg-white/5 border border-white/5 rounded-full flex items-center justify-center mx-auto mb-10">
                       <ShoppingCart className="w-10 h-10 text-zinc-800" />
                    </div>
                    <p className="text-zinc-600 font-mono uppercase tracking-[0.5em] text-xs">Buffer Empty. Source new nodes to begin transaction.</p>
                    <button onClick={() => setCurrentView("Products")} className="mt-12 px-12 py-5 bg-white text-black text-[10px] font-black uppercase tracking-widest rounded-full hover:bg-neon-blue transition-all shadow-xl active:scale-95">Back to Market</button>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
                    <div className="lg:col-span-2 space-y-8">
                       {cart.map(item => (
                         <div key={item.cartId} className="flex flex-col sm:flex-row gap-8 p-8 bg-zinc-950 border border-white/10 rounded-[2.5rem] group relative">
                            <div className="absolute top-6 right-6">
                               <button onClick={() => setCart(prev => prev.filter(x => x.cartId !== item.cartId))} className="p-3 text-zinc-800 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all">
                                  <X className="w-5 h-5" />
                               </button>
                            </div>
                            <div className="w-32 h-32 shrink-0 bg-black rounded-3xl overflow-hidden border border-white/5">
                               <img src={item.image} className="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-300" alt={item.name} />
                            </div>
                            <div className="flex-grow">
                               <div className="mb-4">
                                  <div className="text-[9px] font-black text-neon-blue uppercase tracking-[0.3em] mb-2">{item.category}</div>
                                  <h4 className="text-lg font-bold uppercase tracking-tight text-white mb-2">{item.name}</h4>
                                  <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                                     UID: {item.id.toUpperCase()} 
                                     {item.selectedSize && <>// CAP: {item.selectedSize}</>}
                                     {item.selectedColor && (
                                       <>
                                         // CLR: 
                                         <div 
                                           className="w-2.5 h-2.5 rounded-full border border-white/20" 
                                           style={{ backgroundColor: item.selectedColor === "Titanium Silver" ? "#A8A9AD" : item.selectedColor === "Obsidian Black" ? "#1A1A1A" : item.selectedColor === "Neon Blue" ? "#00E5FF" : item.selectedColor === "Cyber White" ? "#F3F4F6" : item.selectedColor === "Stealth Grey" ? "#374151" : item.selectedColor === "Raw Titanium" ? "#8E8E8E" : item.selectedColor === "Deep Matte" ? "#0D0D0D" : item.selectedColor === "Electric Blue" ? "#00E5FF" : item.selectedColor === "Carbon" ? "#1A1A1A" : "#3F3F46" }} 
                                         />
                                         {item.selectedColor}
                                       </>
                                     )}
                                  </div>
                               </div>
                               <div className="flex justify-between items-end">
                                  <div className="flex items-center gap-3 bg-zinc-900 border border-white/5 p-1.5 rounded-2xl">
                                     <button onClick={() => setCart(prev => prev.map(x => x.cartId === item.cartId ? { ...x, quantity: Math.max(1, x.quantity - 1) } : x))} className="w-10 h-10 flex items-center justify-center text-zinc-500 hover:border-white rounded-xl"> - </button>
                                     <span className="text-xs font-mono font-bold w-6 text-center">{item.quantity}</span>
                                     <button onClick={() => setCart(prev => prev.map(x => x.cartId === item.cartId ? { ...x, quantity: x.quantity + 1 } : x))} className="w-10 h-10 flex items-center justify-center text-zinc-500 hover:border-white rounded-xl"> + </button>
                                  </div>
                                  <div className="flex flex-col items-end">
                                     <span className="text-2xl font-black font-mono text-neon-blue">${(item.price * item.quantity).toLocaleString()}</span>
                                     <span className="text-[10px] text-zinc-600 font-mono italic">Unit Price: ${item.price}</span>
                                  </div>
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                    <div className="space-y-8">
                       <div className="p-10 bg-zinc-900 border border-white/10 rounded-[3rem] sticky top-32 shadow-2xl">
                          <h3 className="text-xs font-black uppercase tracking-[0.4em] mb-12 text-zinc-400 pb-4 border-b border-white/5">Transmission Audit</h3>
                          <div className="space-y-6 mb-12">
                             <div className="flex justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-widest">
                                <span>Buffer Subtotal</span>
                                <span className="text-white">${cart.reduce((a, b) => a + (b.price * b.quantity), 0).toLocaleString()}</span>
                             </div>
                             <div className="flex justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-widest">
                                <span>Neural Tax (0%)</span>
                                <span className="text-white">$0.00</span>
                             </div>
                             <div className="flex justify-between text-zinc-500 text-[10px] uppercase font-bold tracking-widest">
                                <span>Packet Delivery</span>
                                <span className="text-green-500">FREE</span>
                             </div>
                             <div className="pt-8 border-t border-white/5 flex flex-col gap-2">
                                <div className="flex justify-between text-white text-3xl font-black uppercase tracking-tighter">
                                   <span>TOTAL</span>
                                   <span className="text-neon-blue">${cart.reduce((a, b) => a + (b.price * b.quantity), 0).toLocaleString()}</span>
                                </div>
                                <span className="text-[8px] font-mono text-zinc-600 uppercase text-right italic">Encryption verified // 256-bit AES</span>
                             </div>
                          </div>
                          
                          <div className="space-y-4">
                             <button 
                               onClick={() => handleCheckout(cart)}
                               className="w-full py-6 bg-white text-black font-black uppercase tracking-[0.4em] text-[10px] rounded-2xl flex items-center justify-center gap-3 active:scale-95 transition-all shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:bg-neon-blue"
                             >
                                <CheckCircle2 className="w-5 h-5" />
                                Transmit Credits
                             </button>
                             <div className="flex items-center gap-4 justify-center py-4 opacity-30 grayscale">
                                <CreditCard className="w-6 h-6" />
                                <ShieldCheck className="w-6 h-6" />
                                <Globe className="w-6 h-6" />
                             </div>
                          </div>
                       </div>
                    </div>
                 </div>
               )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.main>

      {/* Admin, Comparison, Details Modals remain same as prior logic structure */}
      <AdminDashboard isOpen={isAdminOpen} onClose={() => setIsAdminOpen(false)} products={products} isDarkMode={isDarkMode} user={user} />
      <ComparisonTool 
        isOpen={isComparisonOpen} 
        onClose={() => setIsComparisonOpen(false)} 
        products={comparisonList} 
        removeFromComparison={(id) => setComparisonList(prev => prev.filter(p => p.id !== id))} 
        isDarkMode={isDarkMode}
      />
      <ProductDetailsModal 
        isDarkMode={isDarkMode}
        product={selectedProduct} 
        onClose={() => setSelectedProduct(null)} 
        addToCart={addToCart} 
        onWishlist={toggleWishlist} 
        isWishlisted={wishlist.some(p => p.id === selectedProduct?.id)}
        onCompare={toggleComparison}
        isComparing={comparisonList.some(p => p.id === selectedProduct?.id)}
        setSelectedProduct={setSelectedProduct}
        onGenerateAI={generateAIDescription}
        isGeneratingAI={isGenerating === selectedProduct?.id}
        aiOptions={aiOptions}
        setAiOptions={setAiOptions}
        aiDescription={selectedProduct ? aiDescriptions[selectedProduct.id]?.text : undefined}
        generatedOptions={selectedProduct ? { tone: aiDescriptions[selectedProduct.id]?.tone || "", length: aiDescriptions[selectedProduct.id]?.length || "" } : undefined}
        onResetAI={selectedProduct ? () => resetAIDescription(selectedProduct.id) : undefined}
        reviews={reviews}
        onAddReview={addReview}
        products={products}
      />
      
      {/* Dynamic Footer */}
      <footer className={`py-32 border-t px-6 mt-20 transition-colors duration-200 ${isDarkMode ? "border-white/5 bg-zinc-900" : "border-black/5 bg-zinc-100"}`}>
         <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-20">
            <div className="max-w-md">
               <div className={`flex items-center gap-3 mb-10 text-3xl font-black italic uppercase tracking-tighter transition-colors ${isDarkMode ? "text-white" : "text-zinc-900"}`}>
                  <div className="w-10 h-10 bg-neon-blue rounded-xl flex items-center justify-center text-black">
                     <LayoutGrid className="w-6 h-6" />
                  </div>
                  Neon Market
               </div>
               <p className="text-xs font-mono text-zinc-600 leading-relaxed uppercase tracking-tight mb-12">
                  The primary authorized distributor for neural tech and quantum infrastructure in sector 7-G. We facilitate the trade of experimental hardware with total anonymity and security.
               </p>
               <div className="flex gap-4">
                  {[TrendingUp, ShieldCheck, Zap].map((Icon, idx) => (
                    <div key={idx} className="w-10 h-10 border border-white/5 rounded-xl flex items-center justify-center text-zinc-800 hover:text-neon-blue transition-colors cursor-pointer">
                       <Icon className="w-5 h-5" />
                    </div>
                  ))}
               </div>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-16 md:gap-24">
               <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.4em] mb-10 text-white">Directives</h4>
                  <ul className="space-y-6 text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                     <li onClick={() => setCurrentView("Products")} className="hover:text-neon-blue cursor-pointer transition-colors">Market Main</li>
                     <li onClick={() => setCurrentView("PCBuilder")} className="hover:text-neon-blue cursor-pointer transition-colors">Combat Builds</li>
                     <li className="hover:text-neon-blue cursor-pointer transition-colors">Sector Maps</li>
                  </ul>
               </div>
               <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.4em] mb-10 text-white">Security</h4>
                  <ul className="space-y-6 text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                     <li className="hover:text-neon-blue cursor-pointer transition-colors">Neural Sync</li>
                     <li className="hover:text-neon-blue cursor-pointer transition-colors">Packet Policy</li>
                     <li className="hover:text-neon-blue cursor-pointer transition-colors">Terminals</li>
                  </ul>
               </div>
            </div>
         </div>
         <div className="max-w-7xl mx-auto mt-32 pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="flex items-center gap-4">
               <span className="text-[8px] font-mono text-zinc-800 uppercase tracking-[0.6em]">System Established 2077 // Vector v.4.0.1</span>
            </div>
            <div className="flex gap-12 grayscale opacity-20">
               <Globe className="w-6 h-6" />
               <RotateCcw className="w-6 h-6" />
               <ArrowRight className="w-6 h-6" />
            </div>
         </div>
      </footer>

      {/* Floating Support Trigger */}
      <div className="fixed bottom-8 right-8 z-[100] flex gap-4">
         <motion.button
            whileHover={{ scale: 1.1, rotate: -5 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setIsAiAssistantOpen(!isAiAssistantOpen)}
            className={`w-16 h-16 rounded-[2rem] shadow-2xl flex items-center justify-center transition-all group ${isAiAssistantOpen ? "bg-white text-black" : (isDarkMode ? "bg-zinc-800 text-neon-blue shadow-[0_0_30px_rgba(0,229,255,0.2)]" : "bg-white text-neon-blue shadow-[0_10px_30px_rgba(0,229,255,0.1)]")}`}
         >
            <Bot className="w-7 h-7" />
            <div className={`absolute right-20 whitespace-nowrap bg-black text-neon-blue text-[8px] font-black uppercase tracking-widest px-4 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none border border-neon-blue/20`}>
               Neural Concierge // مساعد Ai
            </div>
         </motion.button>

         <motion.button
            whileHover={{ scale: 1.1, rotate: 5 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setCurrentView("Support")}
            className={`w-16 h-16 rounded-[2rem] shadow-2xl flex items-center justify-center transition-all group ${isDarkMode ? "bg-neon-blue text-black shadow-[0_0_30px_rgba(0,229,255,0.4)]" : "bg-neon-blue text-black shadow-[0_10px_30px_rgba(0,229,255,0.3)]"}`}
         >
            <MessageSquare className="w-7 h-7" />
            <div className="absolute right-20 whitespace-nowrap bg-black text-neon-blue text-[8px] font-black uppercase tracking-widest px-4 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all pointer-events-none border border-neon-blue/20">
               Commence Support Cycle // الدعم
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-ping" />
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
               <span className="text-[6px] text-white font-black animate-pulse">!</span>
            </div>
         </motion.button>
      </div>

      {/* AI Assistant Overlay */}
      <AnimatePresence>
         {isAiAssistantOpen && (
           <motion.div 
             initial={{ opacity: 0, scale: 0.9, y: 20 }}
             animate={{ opacity: 1, scale: 1, y: 0 }}
             exit={{ opacity: 0, scale: 0.9, y: 20 }}
             className={`fixed bottom-28 right-8 z-[110] w-[350px] max-w-[calc(100vw-40px)] rounded-[2.5rem] border overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.5)] transition-colors ${isDarkMode ? "bg-zinc-950 border-white/10" : "bg-white border-black/10"}`}
           >
              <div className="p-6 bg-neon-blue flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <Bot className="w-6 h-6 text-black" />
                    <div>
                       <h3 className="text-black text-[10px] font-black uppercase tracking-widest leading-none">Neural Concierge</h3>
                       <span className="text-black/60 text-[8px] font-black uppercase tracking-widest">Active Link</span>
                    </div>
                 </div>
                 <button onClick={() => setIsAiAssistantOpen(false)} className="p-2 hover:bg-black/10 rounded-full transition-colors">
                    <X className="w-4 h-4 text-black" />
                 </button>
              </div>
              
              <div className="p-6 h-[400px] overflow-y-auto flex flex-col gap-4 custom-scrollbar">
                 <div className={`p-4 rounded-2xl text-[10px] uppercase font-mono leading-relaxed transition-colors ${isDarkMode ? "bg-white/5 text-zinc-400" : "bg-black/5 text-zinc-600"}`}>
                    Identity verified. Interface synchronized. I am the Neural Concierge. How may I optimize your acquisition protocol?
                 </div>
                 
                 {chatHistory.map((chat, idx) => (
                   <div key={idx} className={`p-4 rounded-2xl text-[10px] uppercase font-mono leading-relaxed max-w-[85%] ${chat.role === "user" ? (isDarkMode ? "bg-neon-blue/10 ml-auto border border-neon-blue/20 text-neon-blue" : "bg-neon-blue/5 ml-auto border border-neon-blue/20 text-neon-blue") : (isDarkMode ? "bg-white/5 text-zinc-400 mr-auto" : "bg-black/5 text-zinc-600 mr-auto")}`}>
                      {chat.content}
                   </div>
                 ))}

                 {isAssistantTyping && (
                   <div className={`p-4 rounded-2xl text-[10px] uppercase font-mono leading-relaxed mr-auto opacity-50 ${isDarkMode ? "bg-white/5 text-zinc-400" : "bg-black/5 text-zinc-600"}`}>
                      Calibrating response...
                   </div>
                 )}

                 <div className={`mt-auto p-4 rounded-2xl text-center transition-colors ${isDarkMode ? "bg-neon-blue/5 border border-neon-blue/20" : "bg-neon-blue/5 border border-neon-blue/20"}`}>
                    <p className="text-[8px] font-black text-neon-blue uppercase tracking-widest mb-2 font-mono">Suggested Protocols</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                       {["Explain Shipping", "Product Specs", "Check Status"].map(tag => (
                         <button 
                           key={tag} 
                           onClick={() => { setAssistantValue(tag); }}
                           className="px-3 py-1.5 bg-black/40 text-zinc-500 text-[8px] font-black uppercase tracking-widest rounded-lg hover:text-white transition-colors"
                         >
                           {tag}
                         </button>
                       ))}
                    </div>
                 </div>
              </div>

              <div className="p-4 border-t border-white/5">
                 <form onSubmit={handleAssistantBroadcast} className="relative">
                    <input 
                       type="text" 
                       value={assistantValue}
                       onChange={(e) => setAssistantValue(e.target.value)}
                       placeholder="BROADCAST COMMAND..."
                       disabled={isAssistantTyping}
                       className="w-full bg-black/40 border border-white/5 px-6 py-4 rounded-xl text-[10px] font-mono text-white focus:outline-none focus:border-neon-blue transition-all disabled:opacity-50"
                    />
                    <button 
                       type="submit"
                       disabled={isAssistantTyping || !assistantValue.trim()}
                       className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-neon-blue hover:scale-110 transition-transform disabled:opacity-50 disabled:scale-100"
                    >
                       <ArrowRight className="w-4 h-4" />
                    </button>
                 </form>
              </div>
           </motion.div>
         )}
      </AnimatePresence>
    </div>
  );
}

// --- Reusable Sub-Components ---

function ProductCard({ 
    isDarkMode,
    product, 
    onView, 
    addToCart, 
    onWishlist, 
    isWishlisted, 
    onCompare, 
    isComparing,
    onGenerateAI,
    isGenerating
  }: { 
    isDarkMode: boolean,
    product: Product, 
    onView: (p: Product) => void, 
    addToCart: (p: Product, q?: number, c?: string, s?: string) => void,
    onWishlist: (p: Product) => void,
    isWishlisted: boolean,
    onCompare: (p: Product) => void,
    isComparing: boolean,
    onGenerateAI: (p: Product) => void,
    isGenerating: boolean
} & React.Attributes) {
  const isSoldOut = (product.stock ?? 1) === 0;

  return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className={`p-3 border rounded-[2.5rem] group relative overflow-hidden flex flex-col h-full transition-all duration-300 ${isSoldOut ? "opacity-75" : ""} ${isDarkMode ? "bg-zinc-900/50 border-white/5 hover:border-neon-blue/20" : "bg-white border-black/5 hover:border-neon-blue/20 shadow-sm"}`}
      >
       {/* Badge Container */}
       <div className="absolute top-6 left-6 flex flex-col gap-2 z-20 pointer-events-none">
          {product.isHot && !isSoldOut && (
            <motion.div 
               animate={{ scale: [1, 1.05, 1] }} 
               transition={{ duration: 2, repeat: Infinity }}
               className="px-2 py-1 bg-orange-500 text-white text-[7px] font-black uppercase tracking-[0.2em] rounded-full shadow-lg flex items-center gap-1.5"
            >
               <Zap className="w-2.5 h-2.5" /> High Demand
            </motion.div>
          )}
          {isSoldOut && (
            <div className="px-2 py-1 bg-zinc-800 text-zinc-400 text-[7px] font-black uppercase tracking-[0.2em] rounded-full shadow-lg border border-white/5">
               Depleted
            </div>
          )}
          {product.originalPrice && !isSoldOut && (
             <div className="px-2 py-1 bg-red-600 text-white text-[7px] font-black uppercase tracking-[0.2em] rounded-full shadow-lg">Offer</div>
          )}
       </div>

       <div 
         onClick={() => onView(product)}
         className={`relative aspect-[4/5] mb-4 rounded-[2rem] overflow-hidden shadow-inner cursor-pointer ${isDarkMode ? "bg-zinc-800" : "bg-zinc-100"}`}
       >
          <img 
            src={product.image} 
            loading="lazy"
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-300 ${isSoldOut ? "grayscale opacity-30" : "grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100"}`} 
            alt={product.name} 
          />
          
          {!isSoldOut && (
            <div className="absolute top-4 right-4 flex flex-col gap-2 z-30 translate-x-12 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300">
               <motion.button 
                 whileTap={{ scale: 0.8 }}
                 onClick={(e) => { e.stopPropagation(); onWishlist(product); }} 
                 className={`p-2 rounded-2xl backdrop-blur-xl border shadow-2xl transition-all ${isWishlisted ? "bg-red-500/20 border-red-500 text-red-500 scale-110" : "bg-black/60 border-white/10 text-zinc-400 hover:text-white"}`}
               >
                  <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-current" : ""}`} />
               </motion.button>
               <button onClick={(e) => { e.stopPropagation(); onCompare(product); }} className={`p-2 rounded-2xl backdrop-blur-xl border shadow-2xl ${isComparing ? "bg-neon-blue/20 border-neon-blue text-neon-blue" : "bg-black/60 border-white/10 text-zinc-400 hover:text-white"}`}>
                  <Scale className={`w-3.5 h-3.5`} />
               </button>
               <button 
                  onClick={(e) => { e.stopPropagation(); onGenerateAI(product); }} 
                  disabled={isGenerating}
                  className={`p-2 rounded-2xl backdrop-blur-xl border border-white/10 shadow-2xl bg-black/60 text-zinc-400 hover:text-neon-blue relative overflow-hidden group/ai-btn`}
               >
                  {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin text-neon-blue" /> : <Zap className="w-3.5 h-3.5" />}
                  {isGenerating && (
                    <>
                      <motion.div 
                        layoutId="ai-scan"
                        className="absolute inset-0 bg-neon-blue/20 backdrop-blur-sm"
                        animate={{ y: ["-100%", "100%"] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                         <div className="w-full h-px bg-neon-blue shadow-[0_0_10px_rgba(0,229,255,1)] animate-pulse" />
                      </div>
                    </>
                  )}
               </button>
            </div>
          )}

          <div className="absolute bottom-4 inset-x-4 flex gap-2 translate-y-20 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 z-30">
             <button onClick={(e) => { e.stopPropagation(); onView(product); }} className="flex-grow py-3 bg-white text-black text-[9px] font-black uppercase tracking-widest rounded-2xl hover:bg-neon-blue transition-colors shadow-2xl">
                Inspect Specs
             </button>
          </div>
       </div>

       <div className="px-2 pb-2 flex flex-col flex-grow">
          <div className="flex justify-between items-center mb-3">
             <span className="text-[9px] font-black text-neon-blue uppercase tracking-widest border-l-2 border-neon-blue pl-2">{product.category}</span>
             <div className="flex items-center gap-1.5 bg-white/5 py-1 px-2 rounded-full border border-white/5">
                <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
                <span className={`text-[11px] font-black ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{product.rating.toFixed(1)}</span>
             </div>
          </div>
          <h3 
            onClick={() => onView(product)}
            className="text-sm font-black uppercase tracking-tight italic mb-6 group-hover:text-neon-blue transition-colors cursor-pointer line-clamp-2 leading-tight"
          >
            {product.name}
          </h3>
          
          <div className="mt-auto flex items-end justify-between gap-2">
             <div className="flex flex-col">
                <div className="flex items-baseline gap-1">
                   <span className={`text-xl font-black font-mono tracking-tighter ${isDarkMode ? "text-white" : "text-zinc-900"}`}>${product.price.toLocaleString()}</span>
                </div>
                {product.originalPrice && (
                  <span className="text-[9px] text-zinc-600 line-through font-bold font-mono">${product.originalPrice.toLocaleString()}</span>
                )}
             </div>
             <button 
               disabled={isSoldOut}
               onClick={(e) => { e.stopPropagation(); addToCart(product); }} 
               className={`w-10 h-10 border transition-all rounded-xl flex items-center justify-center active:scale-90 shadow-2xl ${isSoldOut ? "bg-zinc-900 border-white/5 text-zinc-800 cursor-not-allowed" : "bg-white/5 border-white/10 hover:bg-neon-blue hover:text-black hover:border-neon-blue text-white"}`}
             >
                <ShoppingCart className="w-5 h-5" />
             </button>
          </div>
       </div>
    </motion.div>
  );
}

function ProductDetailsModal({ 
  isDarkMode,
  product, 
  onClose, 
  addToCart, 
  onWishlist, 
  isWishlisted,
  onCompare,
  isComparing,
  setSelectedProduct,
  onGenerateAI,
  isGeneratingAI,
  aiOptions,
  setAiOptions,
  aiDescription,
  generatedOptions,
  onResetAI,
  reviews,
  onAddReview,
  products
}: { 
  isDarkMode: boolean,
  product: Product | null, 
  onClose: () => void, 
  addToCart: (p: Product, q: number, c?: string, s?: string) => void,
  onWishlist: (p: Product) => void,
  isWishlisted: boolean,
  onCompare: (p: Product) => void,
  isComparing: boolean,
  setSelectedProduct: (p: Product | null) => void,
  onGenerateAI: (p: Product, options?: any) => void,
  isGeneratingAI: boolean,
  aiOptions: { tone: string, length: string },
  setAiOptions: React.Dispatch<React.SetStateAction<{ tone: string, length: string }>>,
  aiDescription?: string,
  generatedOptions?: { tone: string, length: string },
  onResetAI?: () => void,
  reviews: Review[],
  onAddReview: (productId: string, rating: number, comment: string) => void,
  products: Product[]
}) {
  if (!product) return null;
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0]?.name || "");
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] || "");
  const [mainImage, setMainImage] = useState(product.image);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState("");

  const productReviews = reviews.filter(r => r.productId === product.id);

  const handleReviewSubmit = () => {
    if (!userComment.trim()) return;
    onAddReview(product.id, userRating, userComment);
    setUserComment("");
    setUserRating(5);
  };

  // Reset local state when product changes
  useEffect(() => {
    if (product) {
      setSelectedColor(product.colors?.[0]?.name || "");
      setSelectedSize(product.sizes?.[0] || "");
      setMainImage(product.image);
      setQuantity(1);
    }
  }, [product]);

  return (
    <AnimatePresence>
      <motion.div 
        key="modal-overlay"
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }} 
        className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-8 bg-black/98 backdrop-blur-3xl overflow-y-auto pt-24 pb-12"
      >
         <motion.div 
           initial={{ opacity: 0, scale: 0.95, y: 30 }} 
           animate={{ opacity: 1, scale: 1, y: 0 }} 
           exit={{ opacity: 0, scale: 0.95, y: 30 }}
           className={`w-full max-w-5xl border-2 overflow-hidden flex flex-col lg:flex-row shadow-[0_0_150px_rgba(0,229,255,0.1)] relative rounded-[2.5rem] transition-colors ${isDarkMode ? "bg-zinc-950 border-white/10" : "bg-white border-black/10 shadow-2xl"}`}
         >
            {/* Visual Side */}
            <div className={`w-full lg:w-1/2 relative bg-zinc-900/40 overflow-hidden flex flex-col justify-center items-center border-r transition-colors ${isDarkMode ? "border-white/5" : "border-black/5"}`}>
               <div className="relative w-full h-[320px] sm:h-[400px] md:h-[480px] lg:h-[520px] flex items-center justify-center overflow-hidden">
                  {/* Cybernetic Glow Grid Backdrop */}
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,229,255,0.12)_0%,transparent_70%)] pointer-events-none" />

                    <motion.img 
                      key={mainImage}
                      src={mainImage} 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.3 }}
                      className="max-w-full max-h-full object-contain p-6 md:p-10 select-none drop-shadow-[0_10px_30px_rgba(0,229,255,0.15)] opacity-100 transition-all duration-300 z-10" 
                      alt={product.name}
                    />

                  
                  <div className="absolute top-6 left-6 md:top-10 md:left-10 flex items-center gap-4 z-40">
                    <button 
                      onClick={onClose} 
                      className="px-6 py-4 bg-black/85 border-2 border-neon-blue text-neon-blue rounded-[1.5rem] hover:bg-neon-blue hover:text-black transition-all shadow-[0_0_30px_rgba(0,229,255,0.3)] backdrop-blur-xl flex items-center gap-3 font-black text-[10px] uppercase tracking-widest active:scale-95 duration-200 group"
                    >
                      <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                      <span>Close // خروج</span>
                    </button>
                  </div>

                  <div className="absolute bottom-10 left-10 p-10 bg-black/40 backdrop-blur-md rounded-[2rem] border border-white/5 max-w-sm hidden md:block z-40 group/ai">
                    <div className="flex items-center justify-between mb-3">
                       <span className="text-neon-blue font-mono text-[9px] uppercase tracking-[0.4em] block">
                         {aiDescription ? "Neural Enhanced Protocols" : "Neural Summary"}
                       </span>
                       <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-lg border border-white/10 ml-4 group-hover/ai:opacity-100 opacity-0 transition-opacity">
                         <Sparkles className="w-3 h-3 text-neon-blue" />
                         <span className="text-[7px] font-black uppercase text-zinc-500">AI Active</span>
                       </div>
                    </div>
                    
                    <div className="mb-6 space-y-4">
                       <div className="flex gap-2">
                          <select 
                            value={aiOptions.tone}
                            onChange={(e) => setAiOptions(prev => ({ ...prev, tone: e.target.value }))}
                            className="flex-grow bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-[8px] font-black uppercase tracking-widest text-zinc-400 focus:outline-none focus:border-neon-blue appearance-none cursor-pointer"
                          >
                             {["futuristic", "technical", "marketing"].map(t => (
                               <option key={t} value={t}>{t} Tone</option>
                             ))}
                          </select>
                          <select 
                            value={aiOptions.length}
                            onChange={(e) => setAiOptions(prev => ({ ...prev, length: e.target.value }))}
                            className="flex-grow bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-[8px] font-black uppercase tracking-widest text-zinc-400 focus:outline-none focus:border-neon-blue appearance-none cursor-pointer"
                          >
                             {["short", "medium", "long"].map(l => (
                               <option key={l} value={l}>{l} Length</option>
                             ))}
                          </select>
                       </div>
                       <button 
                          onClick={() => onGenerateAI(product, aiOptions)}
                          disabled={isGeneratingAI}
                          className="w-full py-4 bg-white text-black text-[9px] font-black uppercase tracking-[0.3em] rounded-xl hover:bg-neon-blue transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                       >
                          {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                          {isGeneratingAI ? "Calibrating Neural Net..." : (aiDescription ? "Recalibrate Protocol" : "Synchronize Gemini AI")}
                       </button>
                    </div>

                    <p className="text-[10px] font-bold text-zinc-300 uppercase leading-relaxed tracking-tight">
                      {aiDescription || product.description || "Experimental neural node details pending initialization. Execute Gemini sync for enhanced technical deep-dive."}
                    </p>
                    
                    {aiDescription && (
                      <div className="mt-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                           <div className="flex gap-2">
                             <span className="px-2 py-1 bg-neon-blue/10 border border-neon-blue/30 text-neon-blue text-[7px] font-black uppercase rounded-md tracking-widest">{(generatedOptions?.tone || aiOptions.tone)} Tone</span>
                             <span className="px-2 py-1 bg-white/5 border border-white/10 text-zinc-500 text-[7px] font-black uppercase rounded-md tracking-widest">{(generatedOptions?.length || aiOptions.length)} Length</span>
                           </div>
                           {onResetAI && (
                             <button 
                               onClick={onResetAI}
                               className="p-2 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all shadow-lg shadow-red-500/10"
                               title="Purge Neural Data"
                             >
                                <RotateCcw className="w-3.5 h-3.5" />
                             </button>
                           )}
                        </div>
                        <motion.div 
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          className="h-1 bg-neon-blue origin-left shadow-[0_0_15px_rgba(0,229,255,1)]"
                        />
                      </div>
                    )}
                  </div>
               </div>

               {/* Gallery Thumbnails */}
               {product.images && product.images.length > 1 && (
                 <div className="p-6 bg-black/40 backdrop-blur-md border-t border-white/5 flex gap-4 overflow-x-auto custom-scrollbar">
                   {product.images.map((img, idx) => (
                     <button 
                       key={idx}
                       onClick={() => setMainImage(img)}
                       className={`relative w-24 h-24 rounded-2xl overflow-hidden border-2 transition-all flex-shrink-0 ${mainImage === img ? "border-neon-blue shadow-[0_0_15px_rgba(0,229,255,0.3)]" : "border-white/10 opacity-50 hover:opacity-100"}`}
                     >
                       <img src={img} className="w-full h-full object-cover" alt={`View ${idx + 1}`} />
                     </button>
                   ))}
                 </div>
               )}
            </div>

            {/* Info Side */}
            <div className={`w-full lg:w-1/2 p-8 md:p-12 flex flex-col max-h-[90vh] lg:max-h-none overflow-y-auto custom-scrollbar transition-colors relative ${isDarkMode ? "bg-black" : "bg-white"}`}>
               {/* Border Decoration for Mobile/Large Screens */}
               <div className={`absolute inset-0 pointer-events-none border-t lg:border-t-0 lg:border-l opacity-20 ${isDarkMode ? "border-neon-blue" : "border-zinc-300"}`} />
               
               <div className="relative z-10 mb-8">
                  <div className="flex items-center gap-4 mb-4">
                     <span className="text-neon-blue font-black text-[10px] uppercase tracking-[0.6em] border-l-2 border-neon-blue pl-4 py-1">{product.category}</span>
                     {product.isNew && <span className={`px-3 py-1 border font-black text-[8px] uppercase rounded-full ${isDarkMode ? "bg-white/5 border-neon-blue/30 text-neon-blue" : "bg-neon-blue/10 border-neon-blue/30 text-neon-blue"}`}>New Node</span>}
                     {product.stock === 0 && <span className="px-3 py-1 bg-red-500/20 border border-red-500 text-red-500 font-black text-[8px] uppercase rounded-full tracking-widest">Out of Circuit // نفذ</span>}
                  </div>
                  <h2 className={`text-3xl md:text-5xl font-black italic uppercase tracking-tighter mb-6 leading-none ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{product.name}</h2>
                  <div className="flex items-center gap-8 mb-10">
                     <div className="flex flex-col">
                        <span className="text-shadow-glow text-4xl font-black font-mono text-neon-blue tracking-tighter">${product.price.toLocaleString()}</span>
                        {product.originalPrice && <span className={`text-xs line-through font-mono ${isDarkMode ? "text-zinc-700" : "text-zinc-400"}`}>VAL: ${product.originalPrice.toLocaleString()}</span>}
                     </div>
                     <div className={`h-10 w-px ${isDarkMode ? "bg-white/10" : "bg-black/10"}`} />
                     <div className="flex items-center gap-4">
                        <div className="flex flex-col gap-1">
                           <div className="flex items-center gap-3">
                             <span className={`text-2xl font-black px-2 py-1 rounded-lg border transition-all hover:border-yellow-400 group/rating cursor-pointer ${isDarkMode ? "text-white bg-white/5 border-white/10" : "text-zinc-900 bg-black/5 border-black/10 shadow-sm"}`}>
                                {product.rating?.toFixed(1) || "5.0"}
                             </span>
                             <StarRating rating={product.rating || 5} isDarkMode={isDarkMode} size="md" />
                           </div>
                           <span className={`text-[9px] font-mono uppercase tracking-widest ${isDarkMode ? "text-zinc-600" : "text-zinc-400"}`}>Efficiency Core // تقييم</span>
                        </div>
                     </div>
                  </div>

                  {/* Performance Metric & Detailed Grid */}
                  {product.performance !== undefined && (
                    <div className="space-y-8">
                       <div className={`p-8 rounded-3xl border space-y-4 shadow-inner transition-colors ${isDarkMode ? "bg-zinc-900/50 border-white/5" : "bg-zinc-50 border-black/5"}`}>
                         <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-[0.4em] text-zinc-500">
                           <span>Performance Velocity // الأداء</span>
                           <span className="text-neon-blue">{product.performance}% Optimal</span>
                         </div>
                         <div className={`h-2 rounded-full overflow-hidden border transition-colors ${isDarkMode ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5"}`}>
                           <motion.div 
                             initial={{ width: 0 }}
                             animate={{ width: `${product.performance}%` }}
                             transition={{ duration: 1.2, ease: "easeOut" }}
                             className="h-full bg-gradient-to-r from-neon-blue/40 to-neon-blue shadow-[0_0_15px_rgba(0,229,255,0.5)]"
                           />
                         </div>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-4">
                          <div className={`p-5 border rounded-2xl transition-colors ${isDarkMode ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5"}`}>
                             <div className="text-[8px] font-black text-zinc-600 uppercase mb-2 tracking-widest">Stability Node</div>
                             <div className={`text-xl font-bold font-mono ${isDarkMode ? "text-white" : "text-zinc-900"}`}>99.8%</div>
                          </div>
                          <div className={`p-5 border rounded-2xl transition-colors ${isDarkMode ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5"}`}>
                             <div className="text-[8px] font-black text-zinc-600 uppercase mb-2 tracking-widest">Thermal Sync</div>
                             <div className={`text-xl font-bold font-mono ${isDarkMode ? "text-white" : "text-zinc-900"}`}>-12°C</div>
                          </div>
                       </div>
                    </div>
                  )}
               </div>

               <div className="space-y-12 mb-16">
                  {/* Color Selection */}
                  {product.colors && product.colors.length > 0 && (
                     <div className="space-y-6">
                        <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] pb-2 border-b transition-colors ${isDarkMode ? "text-zinc-500 border-white/5" : "text-zinc-400 border-black/5"}`}>Neural Coating // اللون</h4>
                        <div className="flex flex-wrap gap-4">
                           {product.colors.map(color => (
                             <button 
                                key={color.name}
                                onClick={() => setSelectedColor(color.name)}
                                className={`group relative flex flex-col items-center gap-3 transition-all ${selectedColor === color.name ? "scale-110" : "opacity-40 hover:opacity-100"}`}
                             >
                                <div 
                                   className={`w-12 h-12 rounded-2xl border-2 transition-all p-1 ${selectedColor === color.name ? "border-neon-blue shadow-[0_0_15px_rgba(0,229,255,0.3)] shadow-neon-blue/20" : (isDarkMode ? "border-white/10" : "border-black/5")}`}
                                   style={{ backgroundColor: color.hex }}
                                />
                                <span className={`text-[8px] font-black uppercase tracking-widest ${selectedColor === color.name ? "text-neon-blue" : "text-zinc-600"}`}>{color.name}</span>
                                {selectedColor === color.name && (
                                   <motion.div layoutId="color-marker" className="absolute -top-1 -right-1 w-4 h-4 bg-neon-blue rounded-full flex items-center justify-center">
                                      <CheckCircle2 className="w-2.5 h-2.5 text-black" />
                                   </motion.div>
                                )}
                             </button>
                           ))}
                        </div>
                     </div>
                  )}

                  {/* Size/Storage Selection */}
                  {product.sizes && product.sizes.length > 0 && (
                     <div className="space-y-6">
                        <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] pb-2 border-b transition-colors ${isDarkMode ? "text-zinc-500 border-white/5" : "text-zinc-400 border-black/5"}`}>Capacity Protocol // السعة</h4>
                        <div className="flex flex-wrap gap-3">
                           {product.sizes.map(size => (
                             <button 
                                key={size}
                                onClick={() => setSelectedSize(size)}
                                className={`px-8 py-4 text-[10px] font-black uppercase tracking-widest rounded-2xl border transition-all ${selectedSize === size ? "bg-neon-blue text-black border-neon-blue shadow-[0_0_20px_rgba(0,229,255,0.2)]" : (isDarkMode ? "bg-white/5 border-white/10 text-zinc-500 hover:text-white" : "bg-black/5 border-black/10 text-zinc-400 hover:text-black")}`}
                             >
                                {size}
                             </button>
                           ))}
                        </div>
                     </div>
                  )}

                  <div className="space-y-6">
                     <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] pb-2 border-b transition-colors ${isDarkMode ? "text-zinc-500 border-white/5" : "text-zinc-400 border-black/10"}`}>System Tags // علامات</h4>
                     <div className="flex flex-wrap gap-3">
                        {product.specs.map(s => (
                          <span key={s} className={`px-5 py-2 border text-[9px] font-black uppercase rounded-xl tracking-widest transition-colors ${isDarkMode ? "bg-zinc-900 border-white/5 text-zinc-400" : "bg-black/5 border-black/5 text-zinc-500"}`}>{s}</span>
                        ))}
                     </div>
                  </div>

                  <div className="space-y-6">
                     <div className={`flex items-center justify-between border-b pb-2 transition-colors ${isDarkMode ? "border-white/5" : "border-black/5"}`}>
                        <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] ${isDarkMode ? "text-zinc-500" : "text-zinc-400"}`}>Node Specs // المواصفات</h4>
                        <Loader2 className="w-4 h-4 text-neon-blue animate-spin opacity-50" />
                     </div>
                     <LazySpecs specs={product.hardwareSpecs || { "Model": "Vector-X", "Series": "Alpha", "Architecture": "Neuromorphic" }} isDarkMode={isDarkMode} />
                  </div>

                  {/* Neural Review Protocol */}
                  <div className="space-y-8">
                     <div className={`flex items-center justify-between border-b pb-4 transition-colors ${isDarkMode ? "border-white/5" : "border-black/10"}`}>
                        <h4 className={`text-xl font-black italic uppercase tracking-tighter ${isDarkMode ? "text-white" : "text-zinc-900"}`}>Neural Feedback Matrix // التعليقات</h4>
                        <div className="flex items-center gap-2">
                           <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">{productReviews.length + (product.reviews?.length || 0)} Logs synced</span>
                        </div>
                     </div>
                     
                     <div className="space-y-8">
                        {/* Native Reviews */}
                        {(product.reviews && product.reviews.length > 0) && product.reviews.map(rev => (
                          <div key={rev.id} className={`p-8 border rounded-[2.5rem] relative group transition-all duration-300 ${isDarkMode ? "bg-zinc-900/40 border-white/5 hover:bg-zinc-900" : "bg-white border-black/5 hover:shadow-2xl"}`}>
                             <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-4">
                                   <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-colors ${isDarkMode ? "bg-white/5 text-zinc-500" : "bg-black/5 text-zinc-400"}`}>
                                      <UserIcon className="w-5 h-5" />
                                   </div>
                                   <div className="flex flex-col">
                                      <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{rev.user}</span>
                                      <span className="text-[8px] font-mono text-zinc-600 uppercase">Legacy Log // {rev.date}</span>
                                   </div>
                                </div>
                                <StarRating rating={rev.rating} isDarkMode={isDarkMode} size="sm" />
                             </div>
                             <p className={`text-sm italic font-medium leading-relaxed ${isDarkMode ? "text-zinc-400" : "text-zinc-600"}`}>"{rev.comment}"</p>
                             <div className="absolute top-8 right-8 w-2 h-2 bg-neon-blue rounded-full animate-pulse opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        ))}

                        {/* User Reviews */}
                        {productReviews.map(rev => (
                          <div key={rev.id} className={`p-8 border rounded-[2.5rem] relative group transition-all duration-300 ${isDarkMode ? "bg-zinc-900 border-neon-blue/20" : "bg-white border-neon-blue/10 shadow-xl"}`}>
                             <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-4">
                                   <div className="w-10 h-10 rounded-2xl bg-neon-blue/10 text-neon-blue flex items-center justify-center border border-neon-blue/20">
                                      <UserIcon className="w-5 h-5" />
                                   </div>
                                   <div className="flex flex-col">
                                      <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{rev.userName}</span>
                                      <span className="text-[8px] font-mono text-neon-blue uppercase">Neural Link Sync // {new Date(rev.timestamp).toLocaleDateString()}</span>
                                   </div>
                                </div>
                                <StarRating rating={rev.rating} isDarkMode={isDarkMode} size="sm" />
                             </div>
                             <p className={`text-sm italic font-medium leading-relaxed ${isDarkMode ? "text-zinc-400" : "text-zinc-600"}`}>"{rev.comment}"</p>
                             <div className="absolute top-8 right-8 w-2 h-2 bg-neon-blue rounded-full shadow-[0_0_10px_#00E5FF]" />
                          </div>
                        ))}

                        {/* Add Review Simulation */}
                        <div className="pt-10">
                           <div className={`flex flex-col gap-6 p-8 border rounded-[3rem] transition-all duration-300 ${isDarkMode ? "bg-zinc-950/80 border-white/10 hover:border-neon-blue/30" : "bg-zinc-50 border-black/5 hover:border-neon-blue/30 shadow-inner"}`}>
                              <div className="flex items-center justify-between">
                                 <span className="text-[10px] font-black text-neon-blue uppercase tracking-[0.4em]">Initialize Feedback Stream</span>
                                 <div className="flex gap-2 p-2 bg-white/5 rounded-2xl">
                                    {[1,2,3,4,5].map(i => (
                                      <button 
                                        key={i} 
                                        onClick={() => setUserRating(i)}
                                        className="transition-transform active:scale-90"
                                      >
                                        <Star className={`w-5 h-5 transition-colors ${i <= userRating ? "fill-neon-blue text-neon-blue" : (isDarkMode ? "text-zinc-800" : "text-zinc-200")}`} />
                                      </button>
                                    ))}
                                 </div>
                              </div>
                              <textarea 
                                placeholder="Log your neural insight here // اكتب تعليقا..." 
                                className={`w-full border rounded-[2rem] p-6 text-[11px] font-mono uppercase focus:border-neon-blue outline-none min-h-[140px] transition-all resize-none shadow-inner ${isDarkMode ? "bg-black/50 border-white/5 text-white" : "bg-white border-black/5 text-zinc-900 focus:shadow-2xl"}`}
                                value={userComment}
                                onChange={(e) => setUserComment(e.target.value)}
                              />
                              <div className="flex items-center gap-4">
                                <button 
                                  onClick={handleReviewSubmit}
                                  className="flex-grow py-5 bg-neon-blue text-black text-[10px] font-black uppercase tracking-[0.4em] rounded-[1.5rem] hover:bg-white hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] transition-all active:scale-95"
                                >
                                   Establish Feedback Link
                                </button>
                                <button className={`p-5 border rounded-[1.5rem] transition-all ${isDarkMode ? "bg-white/5 border-white/10 text-zinc-600 hover:text-white" : "bg-black/5 border-black/10 text-zinc-400 hover:text-black"}`}>
                                   <ShieldCheck className="w-5 h-5" />
                                </button>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Diverse Logic Stream (Recommended Products) */}
                  <div className="space-y-8 pt-10">
                     <h4 className={`text-[10px] font-black uppercase tracking-[0.4em] border-b pb-4 transition-colors ${isDarkMode ? "text-zinc-500 border-white/5" : "text-zinc-400 border-black/10"}`}>Neural Synergies // منتجات مكملة</h4>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {(product.relatedIds?.length ? products.filter(p => product.relatedIds!.includes(p.id)) : products.filter(p => p.id !== product.id).slice(0, 3)).map(p => (
                          <div 
                            key={p.id} 
                            onClick={() => { onClose(); setSelectedProduct(p); }}
                            className={`p-4 border rounded-2xl flex gap-4 cursor-pointer hover:border-neon-blue/30 transition-all group ${isDarkMode ? "bg-zinc-900 border-white/5" : "bg-white border-black/5 shadow-sm"}`}
                          >
                             <div className="w-16 h-16 rounded-xl overflow-hidden grayscale group-hover:grayscale-0 transition-all shrink-0">
                                <img src={p.image} className="w-full h-full object-cover" alt={p.name} />
                             </div>
                             <div className="flex flex-col justify-center overflow-hidden">
                                <span className="text-[8px] font-mono text-neon-blue uppercase">{p.category}</span>
                                <h5 className={`text-[10px] font-black uppercase truncate w-32 ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{p.name}</h5>
                                <span className="text-[10px] font-mono text-zinc-500">${p.price}</span>
                             </div>
                          </div>
                        ))}
                     </div>
                  </div>
               </div>

               <div className="mt-auto grid grid-cols-1 sm:grid-cols-4 gap-6 pt-10 border-t border-white/5">
                  <div className={`sm:col-span-1 flex items-center justify-between border p-2 rounded-2xl transition-colors ${isDarkMode ? "border-white/10 bg-zinc-900" : "border-black/10 bg-black/5"}`}>
                     <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-full h-full flex items-center justify-center text-zinc-600 hover:text-white transition-colors"> <Minus className="w-4 h-4" /> </button>
                     <span className={`w-12 text-center font-mono font-black text-lg ${isDarkMode ? "text-white" : "text-zinc-900"}`}>{quantity}</span>
                     <button onClick={() => setQuantity(quantity + 1)} className="w-full h-full flex items-center justify-center text-zinc-600 hover:text-white transition-colors"> <Plus className="w-4 h-4" /> </button>
                  </div>
                  <button 
                    disabled={product.stock === 0}
                    onClick={() => { addToCart(product, quantity, selectedColor, selectedSize); onClose(); }} 
                    className={`sm:col-span-2 py-6 font-black uppercase tracking-[0.4em] text-[10px] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] active:scale-95 transition-all flex items-center justify-center gap-4 ${product.stock === 0 ? "bg-zinc-800 text-zinc-600 cursor-not-allowed" : "bg-white hover:bg-neon-blue text-black"}`}
                  >
                     <ShoppingCart className="w-4 h-4" />
                     {product.stock === 0 ? "Circuit Closed // نفذ" : `Lock Into Buffer // ${(product.price * quantity).toLocaleString()}`}
                  </button>
                  <div className="flex gap-2">
                     <motion.button whileTap={{ scale: 0.8 }} onClick={() => onWishlist(product)} className={`flex-grow p-5 border transition-all rounded-2xl flex items-center justify-center ${isWishlisted ? "bg-red-500/20 border-red-500 text-red-500 scale-110" : (isDarkMode ? "bg-white/5 border-white/10 text-zinc-600 hover:text-white" : "bg-black/5 border-black/10 text-zinc-400 hover:text-black")}`}>
                        <Heart className={`w-5 h-5 ${isWishlisted ? "fill-current" : ""}`} />
                     </motion.button>
                     <motion.button whileTap={{ scale: 0.8 }} onClick={() => onCompare(product)} className={`flex-grow p-5 border transition-all rounded-2xl flex items-center justify-center ${isComparing ? "bg-neon-blue/20 border-neon-blue text-neon-blue scale-110" : (isDarkMode ? "bg-white/5 border-white/10 text-zinc-600 hover:text-white" : "bg-black/5 border-black/10 text-zinc-400 hover:text-black")}`}>
                        <Scale className="w-5 h-5" />
                     </motion.button>
                  </div>
               </div>
               
               {/* Elegant exit button protocol */}
               <div className="mt-8 pt-6 border-t border-white/5 w-full">
                  <button 
                    onClick={onClose}
                    className="w-full py-5 border-2 border-dashed border-red-500/30 hover:border-red-500 text-red-500 hover:bg-red-500/10 text-[10px] font-black uppercase tracking-[0.4em] rounded-[1.5rem] transition-all active:scale-95 flex items-center justify-center gap-3"
                  >
                     <X className="w-4 h-4" />
                     Exit Protocol // خروج من العرض
                  </button>
               </div>
            </div>
         </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}