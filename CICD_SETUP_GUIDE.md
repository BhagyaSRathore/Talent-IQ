# CI/CD Setup Guide

## Overview

Your project now includes a complete CI/CD pipeline using GitHub Actions that:
- ✅ Runs tests on every push and pull request
- ✅ Checks code quality (linting)
- ✅ Builds frontend to verify no build errors
- ✅ Automatically deploys to Render on main branch push
- ✅ Handles production deployments on release tags
- ✅ Automates dependency updates with Dependabot

---

## GitHub Actions Setup

### 1. Add GitHub Secrets

Go to your repository: **Settings → Secrets and variables → Actions**

Add these secrets:

#### For CI/CD Pipeline
```
RENDER_DEPLOY_HOOK=https://api.render.com/deploy/srv-xxx
RENDER_DEPLOY_HOOK_PROD=https://api.render.com/deploy/srv-yyy
```

#### For Frontend Build
```
VITE_CLERK_PUBLISHABLE_KEY=pk_live_your_key
VITE_API_URL=https://your-backend.onrender.com/api
VITE_STREAM_API_KEY=your_stream_key
```

#### For Production (separate from staging)
```
PROD_VITE_CLERK_PUBLISHABLE_KEY=pk_live_prod_key
PROD_VITE_API_URL=https://prod-backend.onrender.com/api
PROD_VITE_STREAM_API_KEY=prod_stream_key
```

### 2. Get Render Deploy Hook

1. Go to Render Dashboard
2. Select your backend service
3. Click **Settings** → **Deploy Hook**
4. Copy the webhook URL
5. Add to GitHub secrets as `RENDER_DEPLOY_HOOK`

Repeat for frontend service and production services.

---

## Workflows Explained

### ci.yml - Continuous Integration

**Triggers:** Every push and pull request to `main` or `develop`

**Jobs:**
1. **backend-test**: Runs Jest tests for backend
2. **frontend-test**: Runs Vitest tests for frontend
3. **frontend-build**: Verifies frontend builds successfully
4. **lint**: Checks code quality with ESLint
5. **deploy**: Triggers Render deployment (only on main branch)

**Duration:** ~3-5 minutes

### deploy-prod.yml - Production Deployment

**Triggers:**
- When you create a GitHub Release
- Manual trigger via "Actions" tab

**Jobs:**
1. Runs all tests (backend + frontend)
2. Builds frontend with production environment variables
3. Triggers production deployment to Render
4. Sends notification on success/failure

**Duration:** ~4-6 minutes

### dependabot.yml - Dependency Updates

**Function:** Automatically creates PRs for dependency updates

**Schedule:**
- NPM packages: Weekly
- GitHub Actions: Monthly

**Configuration:**
- Max 5 open PRs at a time
- Auto-labels PRs
- Requests review from repository owner

---

## Usage Examples

### Running Tests Locally (before push)

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test

# Lint check
cd frontend
npm run lint
```

### Creating a Production Release

1. **Tag a release:**
```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

2. **Create GitHub Release:**
   - Go to repository → Releases → Create Release
   - Choose the tag
   - Add release notes
   - Publish

3. **Automatic deployment starts!**

### Manual Deployment

1. Go to **Actions** tab
2. Select "Production Deployment"
3. Click "Run workflow"
4. Choose environment (production/staging)
5. Click "Run workflow"

---

## Status Badges

Add these to your README.md:

```markdown
![CI/CD](https://github.com/YOUR_USERNAME/TALENT-IQ/workflows/CI/CD%20Pipeline/badge.svg)
![Tests](https://github.com/YOUR_USERNAME/TALENT-IQ/workflows/CI/CD%20Pipeline/badge.svg)
```

---

## Monitoring

### View Workflow Runs
1. Go to **Actions** tab
2. Click on any workflow run
3. View logs for each job
4. Download artifacts (build files)

### Check Deployment Status
1. Workflow completes → Check Render dashboard
2. Backend deployment: 2-3 minutes
3. Frontend deployment: 1-2 minutes

### Common Issues

#### Tests Failing in CI but Pass Locally
```bash
# Ensure dependencies are up to date
npm ci  # (not npm install)

# Check environment variables in GitHub Secrets
```

#### Build Failing
```bash
# Test build locally
cd frontend
npm run build

# Check for missing environment variables
```

#### Deployment Hook Not Working
1. Verify webhook URL in GitHub Secrets
2. Check Render service is active
3. Ensure manual deployments work in Render dashboard

---

## Optimization Tips

### 1. Cache Dependencies (Already configured)
```yaml
uses: actions/setup-node@v3
with:
  cache: 'npm'
```

### 2. Parallel Jobs
Tests run in parallel for faster CI

### 3. Skip CI on Docs Changes
Add to commit message:
```bash
git commit -m "Update README [skip ci]"
```

### 4. Test Coverage Reports
Uncomment codecov upload in ci.yml:
```yaml
- name: Upload Coverage
  uses: codecov/codecov-action@v3
```

Then sign up at codecov.io and add `CODECOV_TOKEN` secret

---

## Advanced: Pre-commit Hooks

Install Husky for local git hooks:

```bash
# Install husky
npm install --save-dev husky

# Initialize
npx husky-init

# Add pre-commit hook
npx husky add .husky/pre-commit "npm test"
```

---

## Rollback Strategy

If deployment fails or has issues:

### Option 1: Revert via Git
```bash
git revert HEAD
git push
```
CI/CD automatically deploys the reverted version

### Option 2: Manual Rollback in Render
1. Go to Render Dashboard
2. Select service
3. Click "Rollback" on previous successful deployment

### Option 3: Redeploy Previous Tag
```bash
# Find previous tag
git tag

# Redeploy it
git checkout v1.0.0
git push origin v1.0.0 --force
```

---

## Security Best Practices

✅ **Never commit secrets** to repository  
✅ **Use GitHub Secrets** for sensitive data  
✅ **Rotate deploy hooks** every 6 months  
✅ **Enable branch protection** on main branch  
✅ **Require PR reviews** before merging  
✅ **Enable Dependabot security updates**

---

## Branch Protection Rules

Recommended settings for `main` branch:

1. Go to **Settings → Branches**
2. Add rule for `main`
3. Enable:
   - ✅ Require pull request reviews (1 approval)
   - ✅ Require status checks (all tests must pass)
   - ✅ Require branches to be up to date
   - ✅ Include administrators
   - ✅ Restrict force pushes

---

## Troubleshooting

### "npm ci" fails
**Solution:** Delete package-lock.json locally, run `npm install`, commit new lock file

### Environment variable not found in build
**Solution:** Add to GitHub Secrets with exact name (case-sensitive)

### Deploy hook returns 404
**Solution:** Generate new deploy hook in Render, update GitHub secret

### Tests timeout
**Solution:** Increase timeout in test configuration or workflow

---

## Next Steps

1. ✅ Commit and push `.github/workflows/` files
2. ✅ Add GitHub Secrets
3. ✅ Push to main branch to test deployment
4. ✅ Create first release (v1.0.0)
5. ✅ Monitor Actions tab for workflow status
6. ✅ Add status badges to README

---

## Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Render Deploy Hooks](https://render.com/docs/deploy-hooks)
- [Dependabot Configuration](https://docs.github.com/en/code-security/dependabot)
- [Branch Protection Rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/defining-the-mergeability-of-pull-requests/about-protected-branches)

---

**Status:** ✅ CI/CD pipeline configured and ready to use!
