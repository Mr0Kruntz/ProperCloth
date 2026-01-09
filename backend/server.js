import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import productRoutes from "./routes/products.js";
import authRoutes from "./routes/auth.js";
import fabricRoutes from "./routes/fabrics.js";
import customizationRoutes from "./routes/customization.js";
import cartRoutes from "./routes/carts.js";
import orderRoutes from "./routes/orders.js";

// Load environment variables from .env file
dotenv.config();

const app = express();

// ===== MIDDLEWARE SETUP =====
// CORS - Allows frontend (different port/domain) to access this API
app.use(cors());

// Parse incoming JSON requests - converts JSON in request body to JavaScript object
app.use(express.json());

// ===== ROUTES SETUP =====
// Any request to /api/products/* goes to productRoutes
app.use("/api/products", productRoutes);

// Any request to /api/auth/* goes to authRoutes
app.use("/api/auth", authRoutes);

// Any request to /api/fabrics/* goes to fabricRoutes
app.use("/api/fabrics", fabricRoutes);

// Any request to /api/customization/* goes to customizationRoutes
app.use("/api/customization", customizationRoutes);

// Any request to /api/cart/* goes to cartRoutes
app.use("/api/cart", cartRoutes);

// Any request to /api/orders/* goes to orderRoutes
app.use("/api/orders", orderRoutes);

// ===== DATABASE CONNECTION =====
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1); // Exit if database connection fails
  });

// ===== ROOT ROUTE =====
// Test route to check if server is running
app.get("/", (req, res) => {
  res.json({
    message: "Proper Cloth Clone API",
    version: "1.0.0",
    endpoints: {
      auth: "/api/auth",
      products: "/api/products",
      fabrics: "/api/fabrics",
      customization: "/api/customization",
      cart: "/api/cart",
      orders: "/api/orders"
    }
  });
});

// ===== ERROR HANDLING MIDDLEWARE =====
// Catches any errors that weren't handled in routes
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong on the server",
    error: process.env.NODE_ENV === "development" ? err.message : undefined
  });
});

// ===== 404 HANDLER =====
// Catches requests to routes that don't exist
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// ===== START SERVER =====
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
});