# Database Backup & Restore Guide

## Overview

Automated MongoDB backup and restore scripts with backup rotation and MongoDB Atlas integration.

---

## Quick Start

### Create Backup
```bash
cd backend
npm run backup
```

### Restore Latest Backup
```bash
npm run restore
```

### Restore Specific Backup
```bash
node src/scripts/restore.js backup-2024-01-15T10-30-00
```

---

## Installation

### 1. Install MongoDB Database Tools

**macOS:**
```bash
brew tap mongodb/brew
brew install mongodb-database-tools
```

**Windows:**
Download from: https://www.mongodb.com/try/download/database-tools

**Linux (Ubuntu/Debian):**
```bash
wget https://fastdl.mongodb.org/tools/db/mongodb-database-tools-ubuntu2204-x86_64-100.9.4.tgz
tar -zxvf mongodb-database-tools-*.tgz
sudo cp mongodb-database-tools-*/bin/* /usr/local/bin/
```

### 2. Verify Installation
```bash
mongodump --version
mongorestore --version
```

---

## Backup Features

### ✅ Automatic Backup Rotation
- Keeps last 7 backups automatically
- Older backups deleted automatically
- Configurable via `MAX_BACKUPS` in script

### ✅ Timestamped Backups
- Format: `backup-YYYY-MM-DDTHH-MM-SS`
- Example: `backup-2024-01-15T10-30-00`
- Easy to identify and restore

### ✅ Backup Statistics
```
📊 Backup Statistics:
   Total backups: 7
   Backup directory: /path/to/backups
   Total size: 125.45 MB
```

### ✅ Error Handling
- Checks for MongoDB Tools
- Validates DB connection
- Provides helpful error messages

---

## MongoDB Atlas Configuration

### Enable Automated Backups (Recommended)

1. **Go to MongoDB Atlas Dashboard**
2. **Select your cluster**
3. **Click "Backup" tab**
4. **Enable Cloud Backup**

**Features:**
- ✅ Automatic daily backups
- ✅ Point-in-time recovery
- ✅ 1-day retention (free tier)
- ✅ Longer retention (paid plans)

### Download Atlas Backup

1. **Go to Backup tab**
2. **Click "Download"** on desired snapshot
3. **Download ZIP file**
4. **Extract and use with mongorestore**

```bash
mongorestore --uri="YOUR_DB_URL" --drop /path/to/extracted/backup
```

---

## Scheduled Backups

### Option 1: Cron Job (Linux/macOS)

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * cd /path/to/backend && npm run backup >> /var/log/backup.log 2>&1

# Add weekly backup on Sunday at 3 AM
0 3 * * 0 cd /path/to/backend && npm run backup
```

### Option 2: Windows Task Scheduler

1. **Open Task Scheduler**
2. **Create Basic Task**
3. **Set trigger** (Daily at 2 AM)
4. **Action:** Start a program
   - Program: `node`
   - Arguments: `src/scripts/backup.js`
   - Start in: `C:\path\to\backend`

### Option 3: GitHub Actions (Automated)

Already configured in `.github/workflows/backup.yml`:

```yaml
name: Database Backup

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM UTC
  workflow_dispatch:  # Manual trigger

jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install MongoDB Tools
        run: |
          wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
          echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
          sudo apt-get update
          sudo apt-get install -y mongodb-database-tools
      - name: Run Backup
        env:
          DB_URL: ${{ secrets.DB_URL }}
        run: |
          cd backend
          npm ci
          npm run backup
      - name: Upload Backup
        uses: actions/upload-artifact@v3
        with:
          name: database-backup
          path: backend/backups/
          retention-days: 30
```

---

## Backup Storage Options

### 1. Local Backups (Default)
- Stored in `backend/backups/`
- Good for: Development, local testing
- Not recommended for: Production

### 2. Cloud Storage (Recommended for Production)

#### AWS S3
```bash
# Install AWS CLI
npm install -g aws-cli

# Upload backup
aws s3 cp backups/ s3://your-bucket/backups/ --recursive

# Download backup
aws s3 cp s3://your-bucket/backups/backup-2024-01-15T10-30-00/ ./backups/ --recursive
```

#### Google Cloud Storage
```bash
# Install gsutil
pip install gsutil

# Upload backup
gsutil -m cp -r backups/ gs://your-bucket/backups/

# Download backup
gsutil -m cp -r gs://your-bucket/backups/backup-2024-01-15T10-30-00/ ./backups/
```

#### Dropbox/Google Drive
Use rclone: https://rclone.org/

---

## Restore Process

### Full Database Restore

```bash
# Restore latest backup
npm run restore

# Restore specific backup
node src/scripts/restore.js backup-2024-01-15T10-30-00
```

**⚠️ Warning:** This will DROP and replace your entire database!

### Partial Collection Restore

```bash
# Restore only specific collection
mongorestore --uri="YOUR_DB_URL" --nsInclude="talentiq.problems" backups/backup-2024-01-15T10-30-00/
```

### Merge Restore (Don't Drop)

```bash
# Restore without dropping (merge with existing data)
mongorestore --uri="YOUR_DB_URL" backups/backup-2024-01-15T10-30-00/
```

---

## Disaster Recovery Plan

### Scenario 1: Accidental Data Deletion

1. **Stop application immediately**
2. **Run restore script:**
   ```bash
   npm run restore
   ```
3. **Verify data integrity**
4. **Restart application**

### Scenario 2: Database Corruption

1. **Enable MongoDB Atlas automated backups**
2. **Use point-in-time recovery**
3. **Restore to time before corruption**

### Scenario 3: Complete Data Loss

1. **Restore from latest Atlas backup** (if enabled)
2. **Or restore from local backup:**
   ```bash
   npm run restore
   ```
3. **Reseed if necessary:**
   ```bash
   npm run seed:problems
   ```

---

## Best Practices

### ✅ DO:
- Enable MongoDB Atlas automated backups
- Schedule daily backups (cron/Task Scheduler)
- Test restore process regularly
- Store backups in multiple locations
- Document backup procedures
- Monitor backup success/failure
- Keep backups for 7-30 days

### ❌ DON'T:
- Rely only on local backups for production
- Store backups on same server as database
- Ignore backup failures
- Keep backups forever (storage cost)
- Backup during peak hours
- Forget to test restore

---

## Monitoring & Alerts

### Check Last Backup
```bash
ls -lt backups/ | head -n 5
```

### Backup Size Monitoring
```bash
du -sh backups/
```

### Email Alerts on Failure
Add to backup script:
```javascript
// Send email on backup failure
import nodemailer from 'nodemailer';

try {
  await createBackup();
} catch (error) {
  await sendEmailAlert(error.message);
  throw error;
}
```

---

## Troubleshooting

### "mongodump: command not found"
**Solution:** Install MongoDB Database Tools (see Installation section)

### "Authentication failed"
**Solution:** Check DB_URL has correct username and password

### "Network timeout"
**Solution:** 
- Check internet connection
- Verify MongoDB Atlas IP whitelist includes your IP
- Try again during off-peak hours

### "Insufficient disk space"
**Solution:**
- Clean old backups manually
- Increase disk space
- Change backup location

### "Permission denied"
**Solution:**
```bash
chmod +x src/scripts/backup.js
chmod +x src/scripts/restore.js
```

---

## Production Checklist

- [ ] MongoDB Atlas automated backups enabled
- [ ] Local backup script tested
- [ ] Scheduled backups configured (cron/scheduler)
- [ ] Backups stored in cloud (S3/GCS)
- [ ] Restore process tested successfully
- [ ] Team trained on backup/restore procedures
- [ ] Monitoring and alerts configured
- [ ] Disaster recovery plan documented
- [ ] Backup encryption enabled (if sensitive data)
- [ ] Compliance requirements met

---

## Additional Resources

- [MongoDB Backup Methods](https://www.mongodb.com/docs/manual/core/backups/)
- [MongoDB Atlas Backup](https://www.mongodb.com/docs/atlas/backup-restore-cluster/)
- [Database Tools Docs](https://www.mongodb.com/docs/database-tools/)

---

**Status:** ✅ Backup and restore scripts ready to use!
