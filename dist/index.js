// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  users;
  transactions;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.transactions = /* @__PURE__ */ new Map();
    const defaultUser = {
      id: "default-user",
      username: "user",
      password: "password",
      balance: "15750.30",
      upiId: "user@voicepay",
      voicePin: null,
      voicePinCreatedAt: null
    };
    this.users.set(defaultUser.id, defaultUser);
    const sampleTransactions = [
      {
        id: randomUUID(),
        userId: "default-user",
        type: "send_money",
        amount: "500.00",
        recipient: "Rahul",
        recipientUpiId: "rahul@paytm",
        description: "Money sent to Rahul",
        status: "completed",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1e3),
        // 2 hours ago
        transactionId: "TXN12345678"
      },
      {
        id: randomUUID(),
        userId: "default-user",
        type: "recharge",
        amount: "399.00",
        recipient: "Jio",
        recipientUpiId: null,
        description: "Jio recharge for 9876543210",
        status: "completed",
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1e3),
        // 1 day ago
        transactionId: "TXN12345679"
      },
      {
        id: randomUUID(),
        userId: "default-user",
        type: "receive_money",
        amount: "1200.00",
        recipient: "Priya",
        recipientUpiId: "priya@gpay",
        description: "Money received from Priya",
        status: "completed",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1e3),
        // 2 days ago
        transactionId: "TXN12345680"
      }
    ];
    sampleTransactions.forEach((transaction) => {
      this.transactions.set(transaction.id, transaction);
    });
  }
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async getUserByUpiId(upiId) {
    return Array.from(this.users.values()).find(
      (user) => user.upiId === upiId
    );
  }
  async createUser(insertUser) {
    const id = randomUUID();
    const user = {
      ...insertUser,
      id,
      balance: "0.00",
      voicePin: null,
      voicePinCreatedAt: null
    };
    this.users.set(id, user);
    return user;
  }
  async updateUserBalance(userId, newBalance) {
    const user = this.users.get(userId);
    if (user) {
      user.balance = newBalance;
      this.users.set(userId, user);
    }
  }
  async updateVoicePin(userId, voicePin) {
    const user = this.users.get(userId);
    if (user) {
      user.voicePin = voicePin;
      user.voicePinCreatedAt = /* @__PURE__ */ new Date();
      this.users.set(userId, user);
    }
  }
  async hasVoicePin(userId) {
    const user = this.users.get(userId);
    return !!(user && user.voicePin);
  }
  async createTransaction(insertTransaction) {
    const id = randomUUID();
    const transactionId = "TXN" + Date.now().toString().slice(-8);
    const transaction = {
      ...insertTransaction,
      id,
      transactionId,
      status: "pending",
      createdAt: /* @__PURE__ */ new Date(),
      recipient: insertTransaction.recipient || null,
      recipientUpiId: insertTransaction.recipientUpiId || null
    };
    this.transactions.set(id, transaction);
    return transaction;
  }
  async getTransactionsByUserId(userId) {
    return Array.from(this.transactions.values()).filter((transaction) => transaction.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  async getTransactionById(id) {
    return this.transactions.get(id);
  }
  async updateTransactionStatus(id, status) {
    const transaction = this.transactions.get(id);
    if (transaction) {
      transaction.status = status;
      this.transactions.set(id, transaction);
    }
  }
};
var storage = new MemStorage();

// server/routes.ts
import { z } from "zod";
var sendMoneySchema = z.object({
  amount: z.string(),
  recipient: z.string(),
  recipientUpiId: z.string()
});
var rechargeSchema = z.object({
  amount: z.string(),
  number: z.string(),
  operator: z.string()
});
var billPaymentSchema = z.object({
  amount: z.string(),
  billType: z.string(),
  billNumber: z.string()
});
async function registerRoutes(app2) {
  const userId = "default-user";
  app2.get("/api/balance", async (req, res) => {
    try {
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ balance: user.balance });
    } catch (error) {
      res.status(500).json({ message: "Failed to get balance" });
    }
  });
  app2.get("/api/transactions", async (req, res) => {
    try {
      const transactions = await storage.getTransactionsByUserId(userId);
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to get transactions" });
    }
  });
  app2.post("/api/send-money", async (req, res) => {
    try {
      const data = sendMoneySchema.parse(req.body);
      const transaction = await storage.createTransaction({
        userId,
        type: "send_money",
        amount: data.amount,
        recipient: data.recipient,
        recipientUpiId: data.recipientUpiId,
        description: `Money sent to ${data.recipient}`
      });
      setTimeout(async () => {
        await storage.updateTransactionStatus(transaction.id, "completed");
        const user = await storage.getUser(userId);
        if (user) {
          const newBalance = (parseFloat(user.balance) - parseFloat(data.amount)).toFixed(2);
          await storage.updateUserBalance(userId, newBalance);
        }
      }, 1e3);
      res.json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });
  app2.post("/api/recharge", async (req, res) => {
    try {
      const data = rechargeSchema.parse(req.body);
      const transaction = await storage.createTransaction({
        userId,
        type: "recharge",
        amount: data.amount,
        recipient: data.operator,
        recipientUpiId: null,
        description: `${data.operator} recharge for ${data.number}`
      });
      setTimeout(async () => {
        await storage.updateTransactionStatus(transaction.id, "completed");
        const user = await storage.getUser(userId);
        if (user) {
          const newBalance = (parseFloat(user.balance) - parseFloat(data.amount)).toFixed(2);
          await storage.updateUserBalance(userId, newBalance);
        }
      }, 1e3);
      res.json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });
  app2.post("/api/pay-bill", async (req, res) => {
    try {
      const data = billPaymentSchema.parse(req.body);
      const transaction = await storage.createTransaction({
        userId,
        type: "bill_payment",
        amount: data.amount,
        recipient: data.billType,
        recipientUpiId: null,
        description: `${data.billType} bill payment for ${data.billNumber}`
      });
      setTimeout(async () => {
        await storage.updateTransactionStatus(transaction.id, "completed");
        const user = await storage.getUser(userId);
        if (user) {
          const newBalance = (parseFloat(user.balance) - parseFloat(data.amount)).toFixed(2);
          await storage.updateUserBalance(userId, newBalance);
        }
      }, 1e3);
      res.json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });
  app2.post("/api/cancel-transaction", async (req, res) => {
    try {
      const { transactionType, amount, recipient } = req.body;
      const transaction = await storage.createTransaction({
        userId,
        type: "cancelled",
        amount: amount || "0",
        recipient: recipient || "N/A",
        recipientUpiId: null,
        description: `Cancelled ${transactionType} transaction`
      });
      await storage.updateTransactionStatus(transaction.id, "cancelled");
      res.json(transaction);
    } catch (error) {
      res.status(400).json({ message: "Failed to record cancelled transaction" });
    }
  });
  app2.post("/api/voice-pin-setup", async (req, res) => {
    try {
      const { voicePin } = req.body;
      if (!voicePin || voicePin.trim().length < 10) {
        return res.status(400).json({
          success: false,
          error: "Voice PIN must be at least 10 characters long"
        });
      }
      const hasExistingPin = await storage.hasVoicePin(userId);
      if (hasExistingPin) {
        return res.status(400).json({
          success: false,
          error: "Voice PIN already exists for this user"
        });
      }
      await storage.updateVoicePin(userId, voicePin.trim());
      const setupTransaction = await storage.createTransaction({
        userId,
        type: "voice_pin_setup",
        amount: "0",
        recipient: "Voice PIN Setup",
        recipientUpiId: null,
        description: `Voice PIN created - phrase length: ${voicePin.trim().length} characters`
      });
      await storage.updateTransactionStatus(setupTransaction.id, "completed");
      res.json({
        success: true,
        message: "Voice PIN created successfully",
        setupId: setupTransaction.id
      });
    } catch (error) {
      console.error("Voice PIN setup error:", error);
      res.status(500).json({
        success: false,
        error: "Voice PIN setup failed"
      });
    }
  });
  app2.get("/api/voice-pin-status", async (req, res) => {
    try {
      const hasPin = await storage.hasVoicePin(userId);
      res.json({ hasVoicePin: hasPin });
    } catch (error) {
      console.error("Voice PIN status check error:", error);
      res.status(500).json({ error: "Failed to check voice PIN status" });
    }
  });
  app2.post("/api/voice-auth", async (req, res) => {
    try {
      const { transcript, confidence, timestamp } = req.body;
      if (!transcript) {
        return res.status(401).json({
          success: false,
          error: "Voice authentication failed - no transcript provided"
        });
      }
      console.log("Voice auth attempt:", { transcript, confidence });
      const currentTime = Date.now();
      if (Math.abs(currentTime - timestamp) > 3e4) {
        return res.status(401).json({
          success: false,
          error: "Voice authentication failed - timestamp out of range"
        });
      }
      const user = await storage.getUser(userId);
      if (!user || !user.voicePin) {
        return res.status(401).json({
          success: false,
          error: "Voice PIN not found - please set up voice PIN first"
        });
      }
      const similarity = calculateTextSimilarity(transcript.toLowerCase().trim(), user.voicePin.toLowerCase().trim());
      console.log("Voice PIN comparison:", {
        spoken: transcript.toLowerCase().trim(),
        stored: user.voicePin.toLowerCase().trim(),
        similarity
      });
      if (similarity < 0.6) {
        return res.status(401).json({
          success: false,
          error: `Voice PIN similarity ${(similarity * 100).toFixed(1)}% is too low. Please speak your personal Voice PIN phrase clearly: "${user.voicePin}"`
        });
      }
      const authTransaction = await storage.createTransaction({
        userId,
        type: "voice_auth",
        amount: "0",
        recipient: "Voice Authentication",
        recipientUpiId: null,
        description: `Personal Voice PIN authentication - similarity: ${(similarity * 100).toFixed(1)}%`
      });
      await storage.updateTransactionStatus(authTransaction.id, "completed");
      res.json({
        success: true,
        authId: authTransaction.id,
        similarity,
        message: "Personal Voice PIN authentication successful"
      });
    } catch (error) {
      console.error("Voice authentication error:", error);
      res.status(500).json({
        success: false,
        error: "Voice authentication system error"
      });
    }
  });
  app2.get("/api/sendOTP", async (req, res) => {
    res.send("OTP sent successfully");
  });
  function calculateTextSimilarity(str1, str2) {
    if (str1 === str2) return 1;
    if (str1.includes(str2) || str2.includes(str1)) return 0.9;
    const words1 = str1.split(" ").filter((w) => w.length > 1);
    const words2 = str2.split(" ").filter((w) => w.length > 1);
    if (words1.length === 0 && words2.length === 0) return 1;
    if (words1.length === 0 || words2.length === 0) return 0;
    let matches = 0;
    for (const word1 of words1) {
      for (const word2 of words2) {
        const distance = levenshteinDistance(word1, word2);
        const maxLen = Math.max(word1.length, word2.length);
        const similarity = 1 - distance / maxLen;
        if (similarity >= 0.7) {
          matches++;
          break;
        }
      }
    }
    const wordSimilarity = matches / Math.max(words1.length, words2.length);
    const charDistance = levenshteinDistance(str1, str2);
    const maxCharLen = Math.max(str1.length, str2.length);
    const charSimilarity = 1 - charDistance / maxCharLen;
    return Math.max(wordSimilarity, charSimilarity * 0.8);
  }
  function levenshteinDistance(str1, str2) {
    const matrix = [];
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[str2.length][str1.length];
  }
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "localhost"
  }, () => {
    log(`serving on port ${port}`);
  });
})();
