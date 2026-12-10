#!/usr/bin/env node
/**
 * MongoDB Database Backup Script
 * 
 * Usage:
 *   node src/scripts/backup.js
 *   npm run backup
 * 
 * Requirements:
 *   - MongoDB Database Tools installed
 *   - DB_URL configured in .env
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const execAsync = promisify(exec);

// Configuration
const DB_URL = process.env.DB_URL;
const BACKUP_DIR = path.join(process.cwd(), 'backups');
const MAX_BACKUPS = 7; // Keep last 7 backups

/**
 * Create backup directory if it doesn't exist
 */
function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    console.log(`✅ Created backup directory: ${BACKUP_DIR}`);
  }
}

/**
 * Generate backup filename with timestamp
 */
function getBackupPath() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  return path.join(BACKUP_DIR, `backup-${timestamp}`);
}

/**
 * Run mongodump command
 */
async function createBackup() {
  if (!DB_URL) {
    throw new Error('DB_URL not found in environment variables');
  }

  const backupPath = getBackupPath();
  const command = `mongodump --uri="${DB_URL}" --out="${backupPath}"`;

  console.log('🔄 Starting database backup...');
  console.log(`📁 Backup location: ${backupPath}`);

  try {
    const { stdout, stderr } = await execAsync(command);
    
    if (stderr && !stderr.includes('done dumping')) {
      console.warn('⚠️  Warnings:', stderr);
    }
    
    console.log('✅ Backup completed successfully!');
    console.log(`📦 Backup saved to: ${backupPath}`);
    
    return backupPath;
  } catch (error) {
    if (error.message.includes('mongodump: command not found')) {
      throw new Error(
        'MongoDB Database Tools not installed.\n' +
        'Install from: https://www.mongodb.com/try/download/database-tools'
      );
    }
    throw error;
  }
}

/**
 * Clean up old backups (keep only MAX_BACKUPS)
 */
function cleanOldBackups() {
  try {
    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.startsWith('backup-'))
      .map(file => ({
        name: file,
        path: path.join(BACKUP_DIR, file),
        time: fs.statSync(path.join(BACKUP_DIR, file)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time);

    if (backups.length > MAX_BACKUPS) {
      const toDelete = backups.slice(MAX_BACKUPS);
      
      console.log(`🗑️  Removing ${toDelete.length} old backup(s)...`);
      
      toDelete.forEach(backup => {
        fs.rmSync(backup.path, { recursive: true, force: true });
        console.log(`   Deleted: ${backup.name}`);
      });
    }
  } catch (error) {
    console.warn('⚠️  Failed to clean old backups:', error.message);
  }
}

/**
 * Get backup statistics
 */
function getBackupStats() {
  try {
    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.startsWith('backup-'));
    
    console.log('\n📊 Backup Statistics:');
    console.log(`   Total backups: ${backups.length}`);
    console.log(`   Backup directory: ${BACKUP_DIR}`);
    
    if (backups.length > 0) {
      let totalSize = 0;
      backups.forEach(backup => {
        const backupPath = path.join(BACKUP_DIR, backup);
        const size = getDirectorySize(backupPath);
        totalSize += size;
      });
      console.log(`   Total size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
    }
  } catch (error) {
    console.warn('⚠️  Failed to get backup stats:', error.message);
  }
}

/**
 * Calculate directory size
 */
function getDirectorySize(dirPath) {
  let size = 0;
  const files = fs.readdirSync(dirPath);
  
  files.forEach(file => {
    const filePath = path.join(dirPath, file);
    const stats = fs.statSync(filePath);
    
    if (stats.isDirectory()) {
      size += getDirectorySize(filePath);
    } else {
      size += stats.size;
    }
  });
  
  return size;
}

/**
 * Main execution
 */
async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('  MongoDB Backup Script');
  console.log('═══════════════════════════════════════════\n');

  try {
    ensureBackupDir();
    await createBackup();
    cleanOldBackups();
    getBackupStats();
    
    console.log('\n✅ Backup process completed!\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Backup failed:', error.message);
    console.error('\nTroubleshooting:');
    console.error('1. Install MongoDB Database Tools');
    console.error('2. Verify DB_URL in .env file');
    console.error('3. Check network connectivity to MongoDB');
    console.error('4. Ensure sufficient disk space\n');
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { createBackup, cleanOldBackups };
