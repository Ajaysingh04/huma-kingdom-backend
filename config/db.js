import mongoose from 'mongoose';
import dns from 'dns';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  console.warn('Could not set custom DNS servers:', e.message);
}

const connectDB = async () => {
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }
  const mongoUri = process.env.MONGO_URI || process.env.DB_URL || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI (or DB_URL/MONGODB_URI) environment variable is required');
  }
  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`MongoDB Connection Error: ${error.message}`);
  }
};

export default connectDB;


