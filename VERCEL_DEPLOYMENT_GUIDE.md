# CloudDeck Demo Platform - Vercel Deployment Guide

## 🚀 Deployment Steps

### 1. Setup Environment Variables
Create a `.env.local` file in your project root with:
```
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/dbname?retryWrites=true&w=majority
ALLOWED_ORIGIN=https://your-vercel-url.vercel.app
```

**IMPORTANT**: Never commit `.env.local` to Git (it's in `.gitignore`). Add secrets in Vercel Dashboard instead.

### 2. Deploy to Vercel
```bash
npm install -g vercel
vercel login
vercel --prod
```

### 3. Add Environment Variables in Vercel Dashboard
- Go to your Vercel project settings
- Navigate to "Environment Variables"
- Add `MONGODB_URI` with your MongoDB connection string
- Add `ALLOWED_ORIGIN` (optional, for CORS)
- Redeploy your project

### 4. Local Development
```bash
npm install
node server.js
```
Then open http://localhost:3000

## ✅ What's Fixed

| Issue | Fix |
|-------|-----|
| ❌ Cannot GET / | ✅ Created `api/index.js` to serve HTML |
| ❌ No Vercel config | ✅ Added `vercel.json` with rewrites |
| ❌ Hardcoded DB URI | ✅ Using `process.env.MONGODB_URI` |
| ❌ Wrong CORS | ✅ Using `process.env.ALLOWED_ORIGIN` |
| ❌ Wrong main in package.json | ✅ Updated to `server.js` |
| ❌ Missing .gitignore | ✅ Updated with `.env*` and `.vercel/` |

## 📁 Project Structure
```
├── api/
│   ├── index.js         (Serves root route on Vercel)
│   ├── auth.js          (POST /api/auth)
│   ├── buy.js           (POST /api/buy)
│   ├── user.js          (GET /api/user)
│   └── db.js            (MongoDB connection)
├── index.html           (Landing page)
├── dashboard.html       (User dashboard)
├── style.css
├── app.js
├── server.js            (Local development only)
├── vercel.json          (Vercel config)
├── package.json
└── .env.local.example   (Template for env variables)
```

## 🔑 Environment Variables
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `ALLOWED_ORIGIN`: Your Vercel deployment URL (for CORS)

## 🐛 Troubleshooting
- **"Cannot GET /"**: Push latest code to Vercel (includes new `api/index.js`)
- **DB Connection Error**: Check `MONGODB_URI` in Vercel Environment Variables
- **CORS Errors**: Update `ALLOWED_ORIGIN` in environment variables

## 📝 Notes
- `server.js` is for **local development only** (uses `app.listen()`)
- Vercel uses **serverless functions** in `/api/` folder
- All static files are served via the `/` rewrite rule
- MongoDB must be reachable from Vercel (use MongoDB Atlas)
