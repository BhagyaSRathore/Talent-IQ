import mongoose from "mongoose";
import { chatClient, streamClient } from "../lib/stream.js";
import Session from "../models/Session.js";
import { mockSessionHelpers, getMockSessions } from "../middleware/mockDatabase.js";

export async function createSession(req, res) {
  try {
    const { problem, difficulty } = req.body;
    const userId = req.user._id;
    const clerkId = req.user.clerkId;

    console.log("Creating session:", { problem, difficulty, userId, clerkId });

    if (!problem || !difficulty) {
      return res.status(400).json({ message: "Problem and difficulty are required" });
    }

    // generate a unique call id for stream video
    const callId = `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    console.log("Generated callId:", callId);

    // create session in db or mock
    let session;
    if (mongoose.connection.readyState === 1) {
      session = await Session.create({ problem, difficulty, host: userId, callId });
      console.log("✅ Session created in DB:", session._id);
    } else {
      // Use mock database for development
      session = mockSessionHelpers.createSession({ 
        problem, 
        difficulty, 
        host: userId, 
        callId,
        status: "active",
        participant: null
      });
      console.log("✅ Session created in MOCK DB (no database connected):", session._id);
    }

    // Only create Stream resources if API keys are configured
    if (process.env.STREAM_API_KEY && process.env.STREAM_API_KEY !== 'your_stream_api_key') {
      try {
        // create stream video call
        await streamClient.video.call("default", callId).getOrCreate({
          data: {
            created_by_id: clerkId,
            custom: { problem, difficulty, sessionId: session._id.toString() },
          },
        });

        // chat messaging
        const channel = chatClient.channel("messaging", callId, {
          name: `${problem} Session`,
          created_by_id: clerkId,
          members: [clerkId],
        });

        await channel.create();
        console.log("✅ Stream resources created");
      } catch (streamError) {
        console.warn("⚠️  Stream API error:", streamError.message);
      }
    } else {
      console.warn("⚠️  Stream API keys not configured - session created without video/chat features");
    }

    res.status(201).json({ session });
  } catch (error) {
    console.error("❌ Error in createSession controller:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
}

export async function getActiveSessions(_, res) {
  try {
    let sessions;
    if (mongoose.connection.readyState === 1) {
      sessions = await Session.find({ status: "active" })
        .populate("host", "name profileImage email clerkId")
        .populate("participant", "name profileImage email clerkId")
        .sort({ createdAt: -1 })
        .limit(20);
    } else {
      // Use mock database
      sessions = mockSessionHelpers.getSessions({ status: "active" });
      console.log("📝 Returning mock sessions (no database connected)");
    }

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getActiveSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getMyRecentSessions(req, res) {
  try {
    const userId = req.user._id;

    let sessions;
    if (mongoose.connection.readyState === 1) {
      // get sessions where user is either host or participant
      sessions = await Session.find({
        status: "completed",
        $or: [{ host: userId }, { participant: userId }],
      })
        .sort({ createdAt: -1 })
        .limit(20);
    } else {
      // Use mock database - filter by userId
      const allSessions = mockSessionHelpers.getSessions();
      sessions = allSessions.filter(s => 
        s.status === "completed" && 
        (s.host === userId || s.participant === userId)
      ).slice(0, 20);
      console.log("📝 Returning mock recent sessions (no database connected)");
    }

    res.status(200).json({ sessions });
  } catch (error) {
    console.log("Error in getMyRecentSessions controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getSessionById(req, res) {
  try {
    const { id } = req.params;

    let session;
    if (mongoose.connection.readyState === 1) {
      session = await Session.findById(id)
        .populate("host", "name email profileImage clerkId")
        .populate("participant", "name email profileImage clerkId");
    } else {
      // Use mock database
      session = mockSessionHelpers.getSession(id);
      console.log("📝 Returning mock session by ID (no database connected)");
    }

    if (!session) return res.status(404).json({ message: "Session not found" });

    res.status(200).json({ session });
  } catch (error) {
    console.log("Error in getSessionById controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function joinSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const clerkId = req.user.clerkId;

    console.log('🔍 Join session request:', {
      sessionId: id,
      userId,
      clerkId,
      userObject: req.user
    });

    let session;
    if (mongoose.connection.readyState === 1) {
      // Use findOneAndUpdate with atomic operation to prevent race condition
      session = await Session.findOneAndUpdate(
        {
          _id: id,
          status: "active",
          participant: null, // Only join if no participant yet
          host: { $ne: userId }, // Ensure user is not the host
        },
        { 
          $set: { participant: userId }
        },
        { 
          new: true, // Return updated document
          runValidators: true 
        }
      ).populate("host", "name email profileImage clerkId")
       .populate("participant", "name email profileImage clerkId");

      if (!session) {
        // Check why the update failed
        const existingSession = await Session.findById(id);
        
        if (!existingSession) {
          return res.status(404).json({ message: "Session not found" });
        }
        
        if (existingSession.status !== "active") {
          return res.status(400).json({ message: "Cannot join a completed session" });
        }
        
        if (existingSession.host.toString() === userId.toString()) {
          return res.status(400).json({ message: "Host cannot join their own session as participant" });
        }
        
        if (existingSession.participant) {
          return res.status(409).json({ message: "Session is full" });
        }

        // Generic error if none of the above
        return res.status(400).json({ message: "Unable to join session" });
      }
    } else {
      // Use mock database
      const mockSessions = getMockSessions();
      let session = mockSessionHelpers.getSession(id);
      
      console.log('📝 Mock session found:', session);
      
      if (!session) {
        console.error('❌ Session not found:', id);
        return res.status(404).json({ message: "Session not found" });
      }
      
      // Get the raw session (without population) for validation
      const rawSession = mockSessions.get(id);
      
      console.log('🔍 Raw session data:', {
        host: rawSession.host,
        participant: rawSession.participant,
        status: rawSession.status
      });
      
      if (rawSession.status !== "active") {
        console.error('❌ Session is not active');
        return res.status(400).json({ message: "Cannot join a completed session" });
      }
      
      // Compare userId strings - need to handle both formats
      const hostId = typeof rawSession.host === 'object' ? rawSession.host._id : rawSession.host;
      
      console.log('🔍 Host comparison:', {
        hostId,
        userId,
        areEqual: hostId === userId
      });
      
      if (hostId === userId) {
        console.error('❌ User is the host');
        return res.status(400).json({ message: "Host cannot join their own session as participant" });
      }
      
      if (rawSession.participant) {
        console.error('❌ Session already has a participant');
        return res.status(409).json({ message: "Session is full" });
      }

      // Update session with participant
      console.log('✅ Adding participant to session');
      mockSessionHelpers.updateSession(id, { participant: userId });
      
      // Get the populated session to return
      session = mockSessionHelpers.getSession(id);
      console.log("📝 User joined mock session successfully:", session);
    }

    // Only add to Stream channel if API keys are configured
    if (process.env.STREAM_API_KEY && process.env.STREAM_API_KEY !== 'your_stream_api_key') {
      try {
        const channel = chatClient.channel("messaging", session.callId);
        await channel.addMembers([clerkId]);
        console.log('✅ User added to Stream channel');
      } catch (streamError) {
        console.warn("⚠️  Stream API not configured, user joined without chat access:", streamError.message);
      }
    }

    res.status(200).json({ session });
  } catch (error) {
    console.error("❌ Error in joinSession controller:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
}

export async function endSession(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    let session;
    if (mongoose.connection.readyState === 1) {
      session = await Session.findById(id);
    } else {
      session = mockSessionHelpers.getSession(id);
    }

    if (!session) return res.status(404).json({ message: "Session not found" });

    // check if user is the host
    if (session.host.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the host can end the session" });
    }

    // check if session is already completed
    if (session.status === "completed") {
      return res.status(400).json({ message: "Session is already completed" });
    }

    // Only delete Stream resources if API keys are configured
    if (process.env.STREAM_API_KEY && process.env.STREAM_API_KEY !== 'your_stream_api_key') {
      try {
        // delete stream video call
        const call = streamClient.video.call("default", session.callId);
        await call.delete({ hard: true });

        // delete stream chat channel
        const channel = chatClient.channel("messaging", session.callId);
        await channel.delete();
      } catch (streamError) {
        console.warn("⚠️  Stream API not configured, session ended without cleaning up video/chat:", streamError.message);
      }
    }

    if (mongoose.connection.readyState === 1) {
      session.status = "completed";
      await session.save();
    } else {
      session = mockSessionHelpers.updateSession(id, { status: "completed" });
      console.log("📝 Mock session ended (no database connected)");
    }

    res.status(200).json({ session, message: "Session ended successfully" });
  } catch (error) {
    console.log("Error in endSession controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}