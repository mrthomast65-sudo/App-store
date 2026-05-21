import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import Stripe from "stripe";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-12-18.acacia" as any,
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Gemini: Generate Product Description
  app.post("/api/generate-description", async (req, res) => {
    try {
      const { productName, category, specs, tone = "futuristic", length = "medium" } = req.body;
      
      let toneDirective = "";
      switch (tone) {
        case "technical": toneDirective = "Use highly technical language, focusing on specifications and architectural details."; break;
        case "marketing": toneDirective = "Use persuasive, benefit-driven language designed for a premium consumer market."; break;
        case "futuristic": toneDirective = "Use neon-themed, cybernetic, and high-tech futuristic language with an 'Our Package' brand vibe."; break;
      }

      let lengthDirective = "";
      switch (length) {
        case "short": lengthDirective = "Keep it extremely concise (max 1 sentence)."; break;
        case "medium": lengthDirective = "Keep it balanced (2-3 sentences)."; break;
        case "long": lengthDirective = "Provide a detailed description (4-5 sentences)."; break;
      }

      const prompt = `Generate a unique product description for a platform called "Our Package".
      Product Name: ${productName}
      Category: ${category}
      Specifications: ${specs?.join(", ") || "Advanced hardware"}
      
      Tone: ${toneDirective}
      Length: ${lengthDirective}
      
      Do not include any meta-talk or introductory phrases, just the description.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });

      res.json({ description: response.text });
    } catch (error: any) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: "Failed to generate description" });
    }
  });

  // Gemini: AI Assistant Chat
  app.post("/api/assistant", async (req, res) => {
    try {
      const { message, history } = req.body;
      
      const systemPrompt = `You are the "Neural Concierge", an AI assistant for "Our Package", an elite high-tech electronics marketplace.
      Your tone: technical, futuristic, neon-inspired, yet helpful.
      Background: 
      - The site features "Daily Bleeds" (deals).
      - Its cart is the "Neural Buffer".
      - It has an "Arena" (PC builder).
      - It supports AI-generated descriptions.
      - Support response time is 2 cycles (48 hours).
      
      Respond concisely (max 3 sentences) in the persona. Respond in the same language as the user (English or Arabic).`;

      const contents = [
        { role: "user", parts: [{ text: systemPrompt }] },
        ...history.map((h: any) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.content }]
        })),
        { role: "user", parts: [{ text: message }] }
      ];

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents,
      });

      res.json({ response: response.text });
    } catch (error: any) {
      console.error("Assistant Error:", error);
      res.status(500).json({ error: "Mental uplink failed" });
    }
  });

  // Stripe Checkout Session
  app.post("/api/create-checkout-session", async (req, res) => {
    try {
      const { items } = req.body;
      
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: items.map((item: any) => ({
          price_data: {
            currency: "usd",
            product_data: {
              name: item.name,
              images: [item.image],
              description: `Category: ${item.category} | Type: ${item.type || 'Standard'}`,
            },
            unit_amount: Math.round(item.price * 100), // Stripe uses cents
          },
          quantity: item.quantity,
        })),
        mode: "payment",
        success_url: `${req.headers.origin}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/cart`,
      });

      res.json({ id: session.id });
    } catch (error: any) {
      console.error("Stripe Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting Vite in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Explicitly serve index.html if vite doesn't catch it
    app.get("*", async (req, res, next) => {
      const url = req.originalUrl;
      if (url.startsWith("/api")) return next();
      
      try {
        let template = await vite.transformIndexHtml(url, `<!DOCTYPE html><html><head></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`);
        // Actually, better to read the real index.html
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Final Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Unhandle Exception:", err.message);
    res.status(500).json({ 
      error: "Protocol Failure", 
      message: process.env.NODE_ENV === "production" ? "Internal Server Error" : err.message 
    });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
