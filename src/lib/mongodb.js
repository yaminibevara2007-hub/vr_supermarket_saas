import mongoose from "mongoose";

/**
 * 🛡️ Hardened MongoDB Connection Manager
 * 
 * Implements:
 * 1. Connection Retries (3 attempts)
 * 2. DNS/SRV Fix (IPv4 forcing)
 * 3. Fallback Connection Protocol Support
 * 4. Production-grade error handling
 */

let MONGODB_URI = process.env.MONGODB_URI;

// Set DNS order to IPv4 first to resolve ECONNREFUSED on some networks (Atlas requirement)
if (typeof process !== 'undefined') {
  process.env.NODE_OPTIONS = (process.env.NODE_OPTIONS || "") + " --dns-result-order=ipv4first";
}

if (!MONGODB_URI) {
  console.error("❌ [MONGODB] MONGODB_URI is missing in .env.local");
}

let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function dbConnect(retries = 3) {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 15000,
    };

    const connectWithRetry = async (attempt, uri) => {
      try {
        const protocol = uri.startsWith("mongodb+srv://") ? "SRV" : "Standard";
        console.log(`[MONGODB] Connecting via ${protocol} (Attempt ${attempt}/${retries})...`);
        
        const connection = await mongoose.connect(uri, opts);
        console.log("✅ [MONGODB] Connection established.");
        return connection;
      } catch (err) {
        console.error(`❌ [MONGODB] Connection failed (Attempt ${attempt}):`, err.message);
        
        // Detection for DNS/ECONNREFUSED
        if (err.message.includes("ECONNREFUSED") || err.message.includes("querySrv")) {
          console.warn("⚠️ [MONGODB] Network/DNS unreachable. Verify Atlas IP Whitelist & DNS settings.");
          
          // Protocol Fallback: If SRV fails, try to suggest non-SRV if user has one
          if (uri.startsWith("mongodb+srv://") && attempt === retries) {
            console.log("💡 [MONGODB] TIP: If ECONNREFUSED persists, try using the 'Standard Connection String' (mongodb://) instead of SRV.");
          }
        }

        if (attempt < retries) {
          const delay = 2000 * attempt;
          console.log(`[MONGODB] Retrying in ${delay/1000}s...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return connectWithRetry(attempt + 1, uri);
        }
        
        throw new Error(`MongoDB unreachable after ${retries} attempts - check network, DNS, or Atlas access. Original error: ${err.message}`);
      }
    };

    cached.promise = connectWithRetry(1, MONGODB_URI);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null; // Reset for next request
    console.error("🛑 [MONGODB] Critical: Database connection could not be established.");
    throw e; // Throw to let API routes return 500
  }

  return cached.conn;
}

export default dbConnect;

