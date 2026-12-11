import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { createServer } from "http";
import path from "path";
import cors from "cors";
import mongoose from "mongoose";
import { serve } from "inngest/express";
import { clerkMiddleware } from "@clerk/express";

import { ENV } from "./lib/env.js";
import { connectDB } from "./lib/db.js";
import { inngest, functions } from "./lib/inngest.js";
import { initializeSocket } from "./lib/socket.js";
import { rateLimiter } from "./middleware/rateLimiter.js";
import { sanitizeInput } from "./middleware/validators.js";
import { validateEnvironment, printFeatureAvailability } from "./lib/validateEnv.js";
import { 
  initSentry, 
  sentryRequestHandler, 
  sentryTracingHandler, 
  sentryErrorHandler,
  captureException 
} from "./lib/sentry.js";

import chatRoutes from "./routes/chatRoutes.js";
import sessionRoutes from "./routes/sessionRoute.js";
import executionRoutes from "./routes/executionRoutes.js";
import problemRoutes from "./routes/problemRoutes.js";

console.log("Starting server initialization...");

// Validate environment variables
validateEnvironment();
printFeatureAvailability();

const app = express();
const httpServer = createServer(app);

const __dirname = path.resolve();

// Initialize Sentry (must be first)
initSentry(app);

// Sentry request handler (must be first middleware)
app.use(sentryRequestHandler());

// Sentry tracing handler (for performance monitoring)
app.use(sentryTracingHandler());

// Initialize Socket.io
initializeSocket(httpServer);

// Security middleware
app.use(express.json({ limit: '10mb' })); // Limit request body size

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// CORS with credentials
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));

// Rate limiting middleware
app.use(rateLimiter);

// Input sanitization
app.use(sanitizeInput);

// Only use Clerk middleware if keys are properly configured
if (process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_PUBLISHABLE_KEY !== 'your_clerk_publishable_key') {
  app.use(clerkMiddleware()); // this adds auth field to request object: req.auth()
} else {
  console.warn("⚠️  Clerk authentication disabled - using placeholder keys");
}

// Routes
app.use("/api/inngest", serve({ client: inngest, functions }));
app.use("/api/chat", chatRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/execute", executionRoutes);
app.use("/api/problems", problemRoutes);

app.get("/health", (req, res) => {
  const features = {
    authentication: !!(ENV.CLERK_PUBLISHABLE_KEY && ENV.CLERK_SECRET_KEY),
    videoChat: !!(ENV.STREAM_API_KEY && ENV.STREAM_API_SECRET),
    codeExecution: !!(ENV.RAPIDAPI_KEY || ENV.JUDGE0_API_KEY),
    errorTracking: !!ENV.SENTRY_DSN,
    backgroundJobs: !!(ENV.INNGEST_EVENT_KEY && ENV.INNGEST_SIGNING_KEY),
    database: mongoose.connection.readyState === 1,
  };
  
  res.status(200).json({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: ENV.NODE_ENV,
    features,
    version: process.env.npm_package_version || '1.0.0',
  });
});

// make our app ready for deployment
if (ENV.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
  });
}

// Sentry error handler (must be before other error handlers)
app.use(sentryErrorHandler());

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  // Capture exception in Sentry (if not already captured)
  if (!err.sentryEventId) {
    captureException(err, {
      url: req.url,
      method: req.method,
      userId: req.user?._id,
    });
  }
  
  // Don't leak error details in production
  if (ENV.NODE_ENV === 'production') {
    res.status(err.status || 500).json({
      message: err.message || 'Internal Server Error',
      // Include Sentry event ID so users can reference it in support tickets
      eventId: err.sentryEventId,
    });
  } else {
    res.status(err.status || 500).json({
      message: err.message || 'Internal Server Error',
      stack: err.stack,
      eventId: err.sentryEventId,
    });
  }
});

const startServer = async () => {
  console.log("Attempting to connect to database...");
  try {
    await connectDB();
    console.log("Database connection attempt completed");

    console.log("Starting Express server on port:", ENV.PORT);
    httpServer.listen(ENV.PORT, () => {
      console.log("✅ Server is running on port:", ENV.PORT);
      console.log("✅ Socket.io is ready for real-time connections");
    });
  } catch (error) {
    console.error("💥 Error starting the server", error);
  }
};

startServer();
