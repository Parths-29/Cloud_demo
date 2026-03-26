const { connectToDatabase, User } = require('./db');

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    await connectToDatabase();
    
    const { userId, planId, planName, price } = req.body;
    
    if (!userId || !planId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Add plan to user's array
    user.plans.push({
      planId,
      planName,
      price,
      status: 'active',
      purchasedAt: new Date()
    });

    await user.save();
    
    return res.status(200).json({ 
      message: 'Plan purchased successfully', 
      plan: user.plans[user.plans.length - 1]
    });

  } catch (error) {
    console.error('Buy error:', error);
    res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
};
