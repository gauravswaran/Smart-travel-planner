import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import Trip from "../../backend/models/Trip.js";

let cachedConnection = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;

  if (!cachedConnection) {
    cachedConnection = mongoose.connect(process.env.MONGODB_URI);
  }

  await cachedConnection;
}

function authenticate(req, res) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      message: "Please login first"
    });
    return null;
  }

  try {
    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    return decoded.userId;
  } catch {
    res.status(401).json({
      message: "Invalid or expired token"
    });
    return null;
  }
}

export default async function handler(req, res) {
  try {
    const userId = authenticate(req, res);

    if (!userId) return;

    await connectDB();

    if (req.method === "GET") {
      const trips = await Trip.find({
        user: userId
      }).sort({ createdAt: -1 });

      return res.status(200).json(trips);
    }

    if (req.method === "POST") {
      const { destination, travelDate, travelers, budget } = req.body;

      const trip = await Trip.create({
        destination,
        travelDate,
        travelers,
        budget,
        user: userId
      });

      return res.status(201).json({
        message: "Trip saved successfully!",
        trip
      });
    }

    return res.status(405).json({
      message: "Method not allowed"
    });

  } catch (error) {
    console.error("Trips API Error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
}