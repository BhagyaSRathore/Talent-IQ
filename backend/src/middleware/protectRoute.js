import { requireAuth } from "@clerk/express";
import mongoose from "mongoose";
import User from "../models/User.js";

// In-memory user store for development without database
const mockUsers = new Map();

export const protectRoute = [
  requireAuth(),
  async (req, res, next) => {
    try {
      const clerkId = req.auth().userId;

      if (!clerkId) return res.status(401).json({ message: "Unauthorized - invalid token" });

      // Check if database is connected
      if (mongoose.connection.readyState !== 1) {
        // Use mock database for development
        let user = mockUsers.get(clerkId);
        
        if (!user) {
          const clerkUser = req.auth();
          user = {
            _id: `mock_${clerkId}`,
            clerkId: clerkId,
            email: clerkUser?.sessionClaims?.email || `user_${clerkId}@temp.com`,
            name: clerkUser?.sessionClaims?.name || clerkUser?.sessionClaims?.firstName || "User",
            profileImage: clerkUser?.sessionClaims?.imageUrl || "",
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          mockUsers.set(clerkId, user);
          console.log("✅ Mock user created for development:", clerkId);
        }

        req.user = user;
        req.useMockDatabase = true;
        return next();
      }

      // find user in db by clerk ID
      let user = await User.findOne({ clerkId });

      // If user doesn't exist, create them automatically
      if (!user) {
        console.log("User not found in DB, creating new user:", clerkId);
        
        // Get user info from Clerk
        const clerkUser = req.auth();
        
        user = await User.create({
          clerkId: clerkId,
          email: clerkUser.sessionClaims?.email || `user_${clerkId}@temp.com`,
          name: clerkUser.sessionClaims?.name || clerkUser.sessionClaims?.firstName || "User",
          profileImage: clerkUser.sessionClaims?.imageUrl || "",
        });
        
        console.log("✅ New user created:", user);
      }

      // attach user to req
      req.user = user;

      next();
    } catch (error) {
      console.error("Error in protectRoute middleware", error);
      
      // Check if it's a MongoDB timeout error
      if (error.name === "MongooseError" || error.message.includes("buffering timed out")) {
        return res.status(503).json({ 
          message: "Database connection timeout - please try again",
          error: "Service temporarily unavailable"
        });
      }
      
      res.status(500).json({ message: "Internal Server Error" });
    }
  },
];