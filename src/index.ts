import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";
import { connectDB } from "./config/database.js";
import { FRONTEND_BASE_URL, PORT } from "./config/env.js";
import { connectRedis, isRedisConnected } from "./config/redis.js";
import { specs, swaggerUi } from "./config/swagger.js";
import { errorMiddleware } from "./middleware/error-middleware.js";
import authRoutes from "./routes/auth-route.js";
import cartRoutes from "./routes/cart-route.js";
import productRoutes from "./routes/product-route.js";
import profileRoutes from "./routes/profile-route.js";

export const app = express();

const allowedOrigins = Array.from(
  new Set(
    [
      FRONTEND_BASE_URL,
      "http://localhost:3000",
      "http://localhost:5173",
    ].filter(Boolean),
  ),
);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.use(cookieParser());

// BetterAuth OAuth callback & native routes (must be mounted before express.json)
app.all("/auth/callback/*splat", toNodeHandler(auth));

app.use(express.json());

// Health check
app.get("/", (_req, res) => {
  res.status(200).json({
    message: "Jersey Contingen API is running",
    database_provider: "turso",
    redis_connected: isRedisConnected(),
  });
});

// Swagger API Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

// Authentication routes 
app.use("/auth", authRoutes);

// Product routes
app.use("/products", productRoutes);

// Cart routes
app.use("/cart", cartRoutes);

// Profile routes (only GET & PATCH)
app.use("/profile", profileRoutes);

// Global error middleware
app.use(errorMiddleware);

async function startServer(): Promise<void> {
  await connectDB();
  await connectRedis();

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
  });
}

if (import.meta.main) {
  void startServer();
}
