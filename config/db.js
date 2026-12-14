import mongoose from 'mongoose';
import dns from 'dns';

// Use public DNS as a fallback for environments where local DNS resolution fails.
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // dns.setServers may be unavailable in some runtimes; safe to ignore.
}

const connectDB = async () => {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (mongoose.connection.readyState === 2) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGO_URI || process.env.DB_URL;
  if (!mongoUri) {
    throw new Error('MONGO_URI (or DB_URL) environment variable is required');
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    throw error;
  }
};

export default connectDB;


