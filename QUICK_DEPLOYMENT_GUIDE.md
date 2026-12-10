# TALENT-IQ Quick Deployment Guide
## Get Your App Live in 30 Minutes ⚡

---

## ✅ Pre-Deployment Checklist (5 minutes)

### 1. Verify Local Environment Works
```bash
# Terminal 1 - Backend
cd backend
npm install
npm run dev

# Terminal 2 - Frontend
cd frontend
npm install
npm run dev
```

**Test these features:**
- [ ] Can create an account / sign in
- [ ] Can create a session
- [ ] Can join a session
- [ ] Code editor loads
- [ ] Can type code
- [ ] Video/chat connects (if Stream configured)

---

## 🚀 Deploy to Render (10 minutes)

### Step 1: Create GitHub Repository
```bash
# If not already done
git init
git add .
git commit -m "Initial commit - Production ready"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/TALENT-IQ.git
git push -u origin main
```

### Step 2: Sign Up for Render
1. Go to https://render.com
2. Sign up with GitHub
3. Authorize Render to access your repositories

### Step 3: Deploy Backend
1. Click "New +" → "Web Service"
2. Connect your TALENT-IQ repository
3. Configure:
   - **Name:** `talentiq-backend`
   - **Region:** Oregon (US West)
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free

4. **Add Environment Variables:**
   ```
   NODE_ENV=production
   PORT=5000
   DB_URL=your_mongodb_connection_string
   JWT_SECRET=your_secure_secret_minimum_32_characters
   CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   CLERK_SECRET_KEY=your_clerk_secret_key
   STREAM_API_KEY=your_stream_api_key
   STREAM_API_SECRET=your_stream_api_secret
   CLIENT_URL=https://talentiq-frontend.onrender.com
   ```

5. Click "Create Web Service"
6. **Copy the backend URL** (e.g., `https://talentiq-backend.onrender.com`)

### Step 4: Deploy Frontend
1. Click "New +" → "Static Site"
2. Connect your TALENT-IQ repository
3. Configure:
   - **Name:** `talentiq-frontend`
   - **Branch:** `main`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install --legacy-peer-deps && npm run build`
   - **Publish Directory:** `dist`

4. **Add Environment Variables:**
   ```
   VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   VITE_API_URL=https://talentiq-backend.onrender.com/api
   VITE_STREAM_API_KEY=your_stream_api_key
   ```

5. Click "Create Static Site"

---

## 🔧 Configuration Details (15 minutes)

### MongoDB Atlas Setup
1. Go to https://cloud.mongodb.com
2. Create free cluster (if not already)
3. **Database Access:**
   - Create user with password
   - Save credentials
4. **Network Access:**
   - Click "Add IP Address"
   - Select "Allow Access from Anywhere" (0.0.0.0/0)
   - Required for Render to connect
5. **Get Connection String:**
   - Click "Connect" → "Connect your application"
   - Copy connection string
   - Replace `<password>` with your actual password
   - Format: `mongodb+srv://username:password@cluster.mongodb.net/talentiq?retryWrites=true&w=majority`

### Clerk Setup (Already Done ✅)
You already have Clerk configured! Just ensure you're using **production keys** not test keys.

**To get production keys:**
1. Go to https://dashboard.clerk.com
2. Select your application
3. Go to "API Keys"
4. Use keys that start with `pk_live_` and `sk_live_` (not `pk_test_`)

### Stream Setup (Already Done ✅)
You already have Stream configured!

**To verify:**
1. Go to https://dashboard.getstream.io
2. Check API keys
3. Verify quota limits (Free tier: 10k video mins, 25k chat messages/month)

### Judge0 Setup (Optional - For Code Execution)
1. Go to https://rapidapi.com/judge0-official/api/judge0-ce
2. Subscribe to free tier (50 requests/day)
3. Copy API key from "X-RapidAPI-Key"
4. Add to backend environment variables:
   ```
   RAPIDAPI_KEY=your_rapidapi_key
   JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
   ```

---

## 🧪 Post-Deployment Testing (10 minutes)

### Wait for Deployment
- Backend: 3-5 minutes
- Frontend: 2-3 minutes

Watch build logs in Render dashboard for errors.

### Test Your Live App

1. **Visit your frontend URL:** `https://talentiq-frontend.onrender.com`

2. **Test Authentication:**
   - [ ] Sign up for new account
   - [ ] Sign in
   - [ ] Dashboard loads

3. **Test Session Creation:**
   - [ ] Click "New Session"
   - [ ] Create session
   - [ ] Redirects to session room

4. **Test Session Room:**
   - [ ] Code editor loads
   - [ ] Can type code
   - [ ] Can change language
   - [ ] Run code (if Judge0 configured)

5. **Test Real-Time Features:**
   - [ ] Open in second browser/incognito
   - [ ] Join same session
   - [ ] Type in one window, see in other (may have delay on free tier)

---

## ⚠️ Common Deployment Issues & Fixes

### Issue 1: "Application Error" on Backend
**Cause:** Environment variables missing or incorrect

**Fix:**
1. Go to Render dashboard → Your backend service
2. Click "Environment"
3. Verify all variables are set correctly
4. Redeploy

### Issue 2: Frontend Can't Connect to Backend
**Cause:** CORS or incorrect API URL

**Fix:**
1. Check `VITE_API_URL` in frontend environment variables
2. Must be: `https://talentiq-backend.onrender.com/api` (with /api)
3. Check `CLIENT_URL` in backend environment variables
4. Must be: `https://talentiq-frontend.onrender.com` (without trailing slash)

### Issue 3: "Cannot connect to MongoDB"
**Cause:** IP whitelist or wrong connection string

**Fix:**
1. MongoDB Atlas → Network Access
2. Ensure 0.0.0.0/0 is whitelisted
3. Verify connection string has correct password
4. Check database name is "talentiq"

### Issue 4: Authentication Not Working
**Cause:** Clerk keys mismatch

**Fix:**
1. Frontend and backend must use same Clerk app
2. Verify `VITE_CLERK_PUBLISHABLE_KEY` matches `CLERK_PUBLISHABLE_KEY`
3. Use production keys (pk_live_) not test keys (pk_test_)

### Issue 5: Video/Chat Not Loading
**Cause:** Stream keys not configured

**Fix:**
1. Stream API keys must match in frontend and backend
2. Check Stream dashboard for quota limits
3. Can proceed without Stream (app still works, just no video/chat)

### Issue 6: Code Execution Fails
**Cause:** Judge0 not configured

**Fix:**
1. Sign up for RapidAPI
2. Add RAPIDAPI_KEY to backend environment
3. Restart backend service
4. App still usable without Judge0 (can write code, just can't run it)

### Issue 7: Backend Slow to Respond (Cold Starts)
**Cause:** Free tier spins down after 15 minutes of inactivity

**Fix:**
- Expected behavior on free tier
- First request takes 30-60 seconds
- Subsequent requests are fast
- Upgrade to paid tier ($7/month) to eliminate cold starts

---

## 📱 Share Your App

**Your live URLs:**
- Frontend: `https://talentiq-frontend.onrender.com`
- Backend API: `https://talentiq-backend.onrender.com/health`

**Add to your portfolio:**
```markdown
## TALENT-IQ - Collaborative Coding Platform
Live Demo: https://talentiq-frontend.onrender.com
GitHub: https://github.com/YOUR_USERNAME/TALENT-IQ

Built with: React, Node.js, MongoDB, Socket.io, Stream SDK
Features: Real-time collaboration, video calls, code execution
```

---

## 🔄 Making Updates

```bash
# 1. Make changes locally
# 2. Test locally
npm run dev

# 3. Commit and push
git add .
git commit -m "Description of changes"
git push origin main

# 4. Render auto-deploys (5-10 minutes)
# Watch progress in Render dashboard
```

---

## 💾 Backup Your Data

### MongoDB Backup
```bash
# Install MongoDB Database Tools
# https://www.mongodb.com/try/download/database-tools

# Backup command
mongodump --uri="YOUR_MONGODB_CONNECTION_STRING" --out=./backup-$(date +%Y%m%d)

# Schedule weekly backups
# Or enable MongoDB Atlas automated backups (Settings → Backup)
```

---

## 📊 Monitor Your App

### Render Dashboard
- Build logs
- Runtime logs
- Metrics (CPU, memory, requests)
- Deployment history

### MongoDB Atlas
- Database size
- Connection count
- Query performance
- Storage usage

### Stream Dashboard
- Video minutes used
- Chat messages count
- Active users
- API calls

---

## 🎯 Next Steps After Deployment

### Immediate (This Week)
1. [ ] Test all features on live site
2. [ ] Share with friends for testing
3. [ ] Collect feedback
4. [ ] Add app to your portfolio/resume

### Short Term (This Month)
1. [ ] Add error tracking (Sentry)
2. [ ] Write basic tests
3. [ ] Add API documentation
4. [ ] Optimize performance

### Long Term (Next Month)
1. [ ] Add analytics (Google Analytics)
2. [ ] Implement CI/CD
3. [ ] Add more problems to database
4. [ ] Consider paid hosting for better performance

---

## 💰 Cost Breakdown (Current Setup)

| Service | Plan | Cost |
|---------|------|------|
| Render (Backend) | Free | $0/month |
| Render (Frontend) | Free | $0/month |
| MongoDB Atlas | Free | $0/month |
| Stream | Free | $0/month |
| Judge0 | Free | $0/month |
| **Total** | | **$0/month** |

**Limitations:**
- Backend cold starts (30-60s)
- 50 code executions/day
- 512MB database
- 10k video minutes/month

**To Upgrade (Optional):**
- Render Starter: $7/month (no cold starts)
- MongoDB Shared: $9/month (2GB storage)
- Judge0 Paid: $10/month (100k executions)
- **Total:** $26/month for production-grade hosting

---

## ✅ Deployment Success!

Your app is now **LIVE** and accessible to anyone with the URL!

**What you've accomplished:**
✅ Full-stack app deployed to production
✅ Real-time collaboration working
✅ Authentication secured
✅ Database in cloud
✅ Modern CI/CD ready

**You can now:**
- Share the link on LinkedIn
- Add to your portfolio website
- Include in job applications
- Demo to potential employers
- Use for mock interviews

---

## 🆘 Need Help?

**Common Resources:**
- Render Docs: https://render.com/docs
- MongoDB Atlas Docs: https://www.mongodb.com/docs/atlas/
- Clerk Docs: https://clerk.com/docs
- Stream Docs: https://getstream.io/docs/

**Check Logs:**
- Render Dashboard → Your Service → Logs tab
- Look for error messages
- Most issues are environment variable related

**Still Stuck?**
1. Check environment variables match exactly
2. Verify MongoDB IP whitelist includes 0.0.0.0/0
3. Ensure API keys are production keys, not test keys
4. Check CORS settings in backend
5. Review build logs for missing dependencies

---

## 🎉 Congratulations!

Your TALENT-IQ platform is **LIVE** and **PRODUCTION-READY**!

You've built a sophisticated full-stack application that demonstrates:
- Modern React development
- RESTful API design
- Real-time WebSocket communication
- Third-party API integration
- Cloud deployment skills
- Security best practices

**This is a portfolio-worthy project! 🚀**

Time to celebrate and share your achievement! 🎊
