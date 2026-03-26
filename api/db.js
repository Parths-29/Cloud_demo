const mongoose = require('mongoose');

// The DB URI provided by the user
const MONGODB_URI = "mongodb+srv://parthsharma1_db_user:Wy0fztKiuSpjSJ5E@cluster0.w0u0ddo.mongodb.net/Cloud_demon?retryWrites=true&w=majority";

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectToDatabase() {
  console.log('--- Connecting to MongoDB Atlas... ---');
  if (cached.conn) {
    console.log('Using cached database connection');
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    console.log('Initiating new database connection...');
    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      console.log('✅ Connected to MongoDB Atlas successfully');
      return mongoose;
    }).catch(err => {
      console.error('❌ MongoDB Connection Error:', err);
      throw err;
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

// User Schema
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, default: 'CloudUser' },
  plans: [{
    planId: String,       // e.g., 't2.micro', 't3.medium'
    planName: String,     // e.g., 'Individual', 'Team'
    price: Number,        // e.g., 8, 74
    status: { type: String, default: 'active' }, // active, stopped, etc.
    purchasedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

// Prevent mongoose overwrite error
const User = mongoose.models.User || mongoose.model('User', UserSchema);

module.exports = { connectToDatabase, User };
