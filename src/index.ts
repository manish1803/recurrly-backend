import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import subscriptionRouter from "./routes/subscriptions";
import insightsRouter from "./routes/insights";

// Load environmental variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for mobile application connections
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// Register Route Handlers
app.use("/api/subscriptions", subscriptionRouter);
app.use("/api/insights", insightsRouter);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Start listening for traffic
app.listen(PORT, () => {
  console.log(`🚀 Recurrly backend service active on http://localhost:${PORT}`);
});
