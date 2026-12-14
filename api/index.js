import app from '../server.js';
import connectDB from '../config/db.js';

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error('Serverless DB connection error:', err);
    return res.status(500).json({ message: 'Database connection failed. Please try again shortly.' });
  }
  return app(req, res);
}
