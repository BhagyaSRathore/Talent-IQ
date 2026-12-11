import dns from "dns";
import mongoose from "mongoose";

import { ENV } from "./env.js";

/**
 * Fix: Node.js may pick up 127.0.0.1 as its DNS server (from resolv.conf or
 * a local DNS proxy) even when the OS network adapter uses a real DNS server.
 * When no local DNS daemon is running on 127.0.0.1, every SRV lookup
 * (required by mongodb+srv:// URIs) fails with ECONNREFUSED — which is what
 * broke the Atlas connection.
 *
 * Solution: Override dns.setServers() before any network call so Node.js
 * uses the correct DNS server. Configure DNS_SERVER in .env for flexibility.
 * Falls back to Google DNS (8.8.8.8) which always works for Atlas hostnames.
 */
const fixDnsServers = () => {
  const currentServers = dns.getServers();
  const hasBrokenLoopback =
    currentServers.length === 1 && currentServers[0] === "127.0.0.1";

  if (hasBrokenLoopback) {
    const dnsServer = process.env.DNS_SERVER || "8.8.8.8";
    console.log(
      `⚠️  Node.js DNS is pointed at 127.0.0.1 (no local DNS daemon). ` +
        `Overriding to ${dnsServer} so Atlas SRV lookups succeed.`
    );
    dns.setServers([dnsServer, "8.8.4.4"]);
  }
};

export const connectDB = async (retries = 3) => {
  try {
    if (!ENV.DB_URL) {
      console.warn(
        "⚠️  DB_URL is not defined in environment variables - running without database"
      );
      return;
    }

    // Ensure DNS can resolve Atlas SRV records before connecting
    fixDnsServers();

    // Set mongoose options for better connection handling
    mongoose.set('bufferTimeoutMS', 5000); // Reduce timeout to 5 seconds
    mongoose.set('bufferCommands', true); // Enable buffering

    const conn = await mongoose.connect(ENV.DB_URL, {
      serverSelectionTimeoutMS: 10000, // 10 second timeout
      socketTimeoutMS: 45000, // 45 second socket timeout
    });
    
    console.log("✅ Connected to MongoDB:", conn.connection.host);
    console.log("✅ Database is ready for queries");
    
    // Handle connection events
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err.message);
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected successfully');
    });

  } catch (error) {
    console.error("❌ Error connecting to MongoDB:", error.message);
    
    if (error.code === "ECONNREFUSED" && error.syscall === "querySrv") {
      console.error(
        "   → DNS SRV lookup failed. Check that your DNS server is reachable."
      );
      console.error(
        "   → Add DNS_SERVER=<your-dns-ip> to backend/.env to override."
      );
    } else if (error.name === "MongooseServerSelectionError") {
      console.error("   → Cannot reach MongoDB server. Please check:");
      console.error("     1. Your internet connection");
      console.error("     2. MongoDB Atlas cluster is running");
      console.error("     3. Your IP address is whitelisted in Atlas");
      console.error("     4. Database credentials are correct");
    }

    // Retry logic
    if (retries > 0) {
      console.log(`   ⏳ Retrying connection... (${retries} attempts remaining)`);
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
      return connectDB(retries - 1);
    }
    
    console.warn("⚠️  Continuing without database connection for development");
    console.warn("⚠️  API endpoints requiring database will return 503 errors");
    // Don't exit the process, just warn and continue
  }
};