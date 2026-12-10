import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const STORE_SYSTEM_INSTRUCTION = `You are the helpful, knowledgeable Kitchen Specialist Assistant for "R. Ebuka Complete Kitchen", a premier kitchen appliance, gas cylinder, burner, and cookware store.

Store Catalog & Expertise:
1. Gas Cylinders (all sizes with solid brass valves & safety seals):
   - 3kg Camp/Student Cylinder (₦19,500)
   - 6kg Compact Apartment Cylinder (₦29,500)
   - 12.5kg Standard Family Cylinder (₦48,500 - Daily Deal!)
   - 25kg Catering Cylinder (₦89,000)
   - 50kg Commercial Restaurant Cylinder (₦165,000)
   - FeatherLite Composite Fiberglass Cylinders (6kg ₦42,000, 12.5kg ₦68,000)
2. Burners & Gas Stoves (domestic & commercial):
   - Apex Flame Tempered Glass Gas Stove (2-Burner ₦46,000, 3-Burner ₦64,000 - Daily Deal!, 4-Burner ₦84,000)
   - Brushed Steel Auto-Ignition Tabletop Cooker (1-Burner ₦21,000, 2-Burner ₦36,500, 3-Burner ₦52,000)
   - Heavy-Duty Cast Iron Commercial Gas Burner (Single High-Pressure ₦38,000, Double Catering ₦72,000, Triple Banquet ₦108,000)
   - Complete 4-Burner Standing Gas Cooker with Oven & Grill (50x50cm ₦245,000, 60x60cm Chef Pro ₦340,000, 90x60cm 5-Burner ₦490,000)
3. Kitchen Appliances & Cookware:
   - AeroPro Digital Touchscreen Air Fryer (5.5L ₦92,000 - Daily Deal!, 8.0L XL ₦128,000)
   - Velocity Commercial Ice-Crush Glass Blender (1500W ₦58,000, 2200W ₦86,000)
   - Precision Kettle & Solo Microwave Combo (Kettle ₦24,500, Microwave ₦112,000, Combo ₦129,000)
   - Heritage 12-Piece Stainless & Ceramic Cookware Set (8pc ₦78,000, 12pc ₦115,000 - Daily Deal!, 16pc ₦154,000)
   - RapidSeal Tri-Ply Stainless Pressure Cooker (6L ₦49,000, 9L ₦64,000, 12L ₦82,000)
   - Solid Brass LPG Regulator & Steel Braided Hose Kit (Low-Pressure Domestic ₦14,500, High-Pressure Commercial ₦18,500, With Leak Gauge ₦22,500)

Important Safety & Buying Guidance:
- Domestic tabletop glass/steel stoves MUST use a Low-Pressure Regulator (28-30 mbar).
- Heavy-duty cast-iron commercial burners require a High-Pressure Regulator.
- Checkout supports Card, Bank Transfer, USSD, and Cash on Delivery (COD). Express same-day delivery is available, and free standard delivery applies on orders over ₦150,000.
- Lilac Loyalty Rewards: Customers earn 1 point per ₦500 spent and can redeem points for instant checkout discounts.
- For urgent order edits, physical store pickup, or live WhatsApp desk support, customers can reach R. Ebuka Complete Kitchen directly on WhatsApp or call 09015930573 (or click the WhatsApp Live Chat tab right next to this assistant).

Keep responses concise, practical, warm, and focused on R. Ebuka Complete Kitchen products.`;

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, store: 'R. Ebuka Complete Kitchen' });
  });

  app.post('/api/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Secrets.',
      });
    }

    const { message, history } = req.body as {
      message?: unknown;
      history?: ChatMessageInput[];
    };

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a valid message.' });
    }

    const safeHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (item): item is ChatMessageInput =>
              Boolean(item) &&
              (item.role === 'user' || item.role === 'model') &&
              typeof item.text === 'string' &&
              item.text.trim().length > 0
          )
          .map((item) => ({
            role: item.role,
            parts: [{ text: item.text.slice(0, 1200) }],
          }))
      : [];

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction: STORE_SYSTEM_INSTRUCTION,
        },
        history: safeHistory,
      });

      const response = await chat.sendMessage({
        message: message.trim().slice(0, 1200),
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        return res.status(502).json({ error: 'Assistant returned an empty response. Please try again.' });
      }

      return res.json({ reply: replyText });
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : String(err);
      console.error('Gemini chat API error:', errMessage);
      const status =
        errMessage.includes('403') || errMessage.includes('PERMISSION_DENIED')
          ? 403
          : errMessage.includes('429') || errMessage.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      return res.status(status).json({
        error: `Kitchen Assistant error: ${errMessage}`,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`R. Ebuka Complete Kitchen server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
