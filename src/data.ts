export interface Review {
  id: string;
  user: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  image: string;
  images?: string[];
  specs: string[];
  hardwareSpecs?: Record<string, string>;
  performance?: number;
  description: string;
  compatibility: string[];
  rating?: number;
  reviews?: Review[];
  stock?: number;
  isNew?: boolean;
  isHot?: boolean;
  relatedIds?: string[];
  colors?: { name: string, hex: string }[];
  sizes?: string[];
  type?: string;
}

export const PRODUCTS: Product[] = [
  {
    id: "1",
    name: "Quantum X1 Smartphone",
    category: "Mobile",
    price: 1099,
    originalPrice: 1299,
    type: "Quantum",
    image: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1598327105666-5b89351aff97?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?q=80&w=1200&auto=format&fit=crop"
    ],
    specs: ["Snapdragon Gen 5", "16GB RAM", "1TB SSD"],
    performance: 98,
    hardwareSpecs: {
      "Processor": "Snapdragon Gen 5 Neural",
      "Memory": "16GB LPDDR5X",
      "Storage": "1TB NVMe Pro",
      "Display": "6.8\" Quantum OLED",
      "Battery": "6000mAh Fusion"
    },
    description: "The Quantum X1 redefines mobile logic with a custom-baked Snapdragon processor and liquid titanium cooling for zero-latency neural processing.",
    compatibility: ["Neural Link v2", "Titan Hub", "Global Satellite Network"],
    isNew: true,
    isHot: true,
    stock: 24,
    rating: 4.8,
    reviews: [
      { id: "r1", user: "Operator-77", rating: 5, comment: "Latency is practically non-existent. Truly quantum.", date: "2077-04-12" },
      { id: "r2", user: "Cyber_Mage", rating: 4, comment: "Excellent build quality, though the titanium is a bit heavy.", date: "2077-04-15" }
    ],
    colors: [
      { name: "Titanium Silver", hex: "#A8A9AD" },
      { name: "Obsidian Black", hex: "#1A1A1A" },
      { name: "Neon Blue", hex: "#00E5FF" }
    ],
    sizes: ["256GB", "512GB", "1TB"]
  },
  {
    id: "2",
    name: "Neural-Link Pro Headset",
    category: "Audio",
    price: 449,
    originalPrice: 549,
    type: "Neural",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?q=80&w=1200&auto=format&fit=crop"
    ],
    specs: ["Active Noise Control", "Spatial Audio", "48h Battery"],
    performance: 94,
    hardwareSpecs: {
      "Driver": "50px Beryllium Neural",
      "Frequency": "5Hz - 45kHz",
      "Noise Control": "Adaptive AI ANC",
      "Battery": "48 Hours Quantum",
      "Interface": "Neural-Link High-Speed"
    },
    description: "Direct-to-cortex audio transmission with zero harmonic distortion. Encased in a lightweight carbon-titanium frame.",
    compatibility: ["Quantum X1", "PC-01 Neural Gateway", "Smart Home Core"],
    stock: 0,
    rating: 4.6,
    reviews: [
      { id: "r3", user: "SoundArchitect", rating: 5, comment: "The spatial staging is unreal. Best in sector.", date: "2077-05-01" }
    ],
    colors: [
      { name: "Cyber White", hex: "#F3F4F6" },
      { name: "Stealth Grey", hex: "#374151" }
    ],
    sizes: ["Standard", "Pro-Fit"]
  },
  {
    id: "3",
    name: "Titan Blade Laptop",
    category: "Computing",
    price: 2199,
    originalPrice: 2499,
    type: "Titanium",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?q=80&w=1200&auto=format&fit=crop"
    ],
    specs: ["RTX 5090", "OLED 240Hz", "Liquid Cooling"],
    performance: 99,
    hardwareSpecs: {
      "Processor": "Core i9-14900HX",
      "Graphics": "RTX 5090 Neo Edition",
      "Memory": "64GB DDR5 6400MHz",
      "Display": "16\" 4K OLED 240Hz",
      "Cooling": "Vapor Chamber Liquid"
    },
    description: "A workstation designed for neural architecture simulation and high-velocity code execution. Featuring a full titanium chassis.",
    compatibility: ["External GPU Hub", "Titanium Cloud Backup", "8K Multi-Display"],
    isNew: true,
    stock: 8,
    rating: 4.9,
    colors: [
      { name: "Raw Titanium", hex: "#8E8E8E" },
      { name: "Deep Matte", hex: "#0D0D0D" }
    ],
    sizes: ["14-inch", "16-inch"]
  },
  {
    id: "4",
    name: "Chronos V Watch",
    category: "Wearables",
    price: 329,
    originalPrice: 399,
    type: "Cyber",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1508685096489-77a5ad2ba8e9?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1544117519-31a4b719223d?q=80&w=1200&auto=format&fit=crop"
    ],
    specs: ["Holographic Display", "Biometric Scan", "Titanium Case"],
    performance: 82,
    description: "Real-time biometric monitoring via skin-surface neural sensors. Built to survive vacuum conditions.",
    compatibility: ["Quantum X1", "Health-Sync Protocol", "Emergency Signal"],
    stock: 42,
    rating: 4.5,
    colors: [
        { name: "Electric Blue", hex: "#00E5FF" },
        { name: "Carbon", hex: "#1A1A1A" }
    ],
    sizes: ["42mm", "46mm"]
  },
  ...Array.from({ length: 60 }).map((_, i) => {
    const techImages = [
      "https://images.unsplash.com/photo-1518770660439-4636190af475",
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b",
      "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158",
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c",
      "https://images.unsplash.com/photo-1531297484001-80022131f5a1",
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e",
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5",
      "https://images.unsplash.com/photo-1555664424-778a1bc5e6b7",
    ];
    const techNames = [
      "Onyx Sentry Drone", "Cortex Vision Lens", "Neural Sync Hub", "Titan Data Rack", "Bio-Cell Regenerator",
      "Plasma Arc Welder", "Quantum Encryption Key", "Nebula Router", "Void Storage Cell", "Pulse Harmonic Tuner"
    ];
    const techCategories = ["Mobile", "Audio", "Computing", "Wearables", "Robotics", "Infrastructure", "Security"];
    const type = ["Neural", "Quantum", "Plasma", "Bio", "Titan", "Cyber", "Kinetic"][i % 7];
    const price = (299 + (i * 147)) % 4500 + 100;
    
    return {
      id: `dyn-${i + 11}`,
      name: `${techNames[i % techNames.length]} G${i + 1}`,
      category: techCategories[i % techCategories.length],
      price: price,
      originalPrice: (i % 6 === 0) ? Math.floor(price * 1.25) : undefined,
      type: type,
      image: `${techImages[i % techImages.length]}?q=80&w=1200&auto=format&fit=crop`,
      images: [
        `${techImages[i % techImages.length]}?q=80&w=1200&auto=format&fit=crop`,
        `${techImages[(i+1) % techImages.length]}?q=80&w=1200&auto=format&fit=crop`
      ],
      specs: [`${type} Core Level ${i % 5 + 1}`, "Neural Link Compatible", "Sub-Atomic Accuracy"],
      performance: 75 + (i % 25),
      hardwareSpecs: { 
        "Architecture": `${type} Gen ${i + 1}`, 
        "Efficiency": `${90 + (i % 10)}%`, 
        "Bandwidth": `${50 + i} Tbps` 
      },
      description: `State-of-the-art ${type.toLowerCase()} technology designed for high-intensity professional use in extreme environments. Protocol ${i * 7} enabled.`,
      compatibility: ["Neural Uplink v4", "Global Defense Net"],
      stock: (i % 12 === 0) ? 0 : 5 + (i % 30),
      rating: 4.0 + (Math.random() * 0.9),
      isNew: i % 8 === 0,
      isHot: i % 10 === 0,
      colors: [
        { name: "Neon Blue", hex: "#00E5FF" },
        { name: "Stealth", hex: "#1A1A1A" },
        { name: "Quantum Lead", hex: "#3F3F46" }
      ],
      sizes: i % 2 === 0 ? ["Standard", "Pro-Grade"] : ["128GB", "256GB", "512GB"]
    };
  })
];
