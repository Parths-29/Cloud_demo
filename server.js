// ⚠️ LOCAL DEVELOPMENT ONLY
// This file is used for local development with 'node server.js'
// On Vercel, the app uses /api/ serverless functions instead

const express = require('express');
const path = require('path');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Serve static files (HTML, CSS, JS)
app.use(express.static(__dirname));

// Mount Vercel Serverless Functions as Express routes
app.post('/api/auth', require('./api/auth'));
app.post('/api/buy', require('./api/buy'));
app.get('/api/user', require('./api/user'));

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n✅ Local Server is running!`);
  console.log(`➡️  Open http://localhost:${PORT} in your browser to test the site.\n`);
});
