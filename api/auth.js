const { connectToDatabase, User } = require('./db');

module.exports = async (req, res) => {
  // Add CORS headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*'); // Or restrict to your Vercel domain
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    console.log(`Auth Request: ${req.method} ${req.url} - Mode: ${req.body.mode}, Email: ${req.body.email}`);
    await connectToDatabase();
    
    const { mode, email, password, name } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (mode === 'signup') {
      // Create user
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }
      
      const newUser = new User({ email, password, name: name || email.split('@')[0] });
      await newUser.save();
      
      return res.status(200).json({ 
        message: 'Account created successfully', 
        user: { id: newUser._id, email: newUser.email, name: newUser.name } 
      });
    } else {
      // Login user
      const user = await User.findOne({ email, password });
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      
      return res.status(200).json({ 
        message: 'Logged in successfully', 
        user: { id: user._id, email: user.email, name: user.name } 
      });
    }

  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
};
