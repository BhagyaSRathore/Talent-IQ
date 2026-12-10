#!/usr/bin/env node
/**
 * MongoDB Database Restore Script
 * 
 * Usage:
 *   node src/scripts/restore.js
 *   node src/scripts/restore.js backup-2024-01-15T10-30-00
 *   npm run restore
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import readline from 'readline';

dotenv.config();

const execAsync = promisify(exec);
const BACKUP_DIR = path.join(process.cwd(), 'backups');
const DB_URL = process.env.DB_URL;

/**
 * List available backups
 */
function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) {
    return [];
  }

  return fs.readdirSync(BACKUP_DIR)
    .filter(file => file.startsWith('backup-'))
    .map(file => ({
      name: file,
      path: path.join(BACKUP_DIR, file),
      time: fs.statSync(path.join(BACKUP_DIR, file)).mtime,
    }))
    .sort((a, b) => b.time - a.time);
}

/**
 * Ask user for confirmation
 */
function confirmRestore() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    rl.question('⚠️  This will OVERWRITE your current database. Continue? (yes/no): ', (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes');
    });
  });
}

/**
 * Restore from backup
 */
async function restoreBackup(backupPath) {
  if (!fs.existsSync(backupPath)) {
    throw new Error(`Backup not found: ${backupPath}`);
  }

  const command = `mongorestore --uri="${DB_URL}" --drop "${backupPath}"`;

  console.log('🔄 Starting database restore...');
  console.log(`📁 Restoring from: ${backupPath}`);

  try {
    const { stdout, stderr } = await execAsync(command);
    
    if (stderr && !stderr.includes('done')) {
      console.warn('⚠️  Warnings:', stderr);
    }
    
    console.log('✅ Restore completed successfully!');
    return true;
  } catch (error) {
    if (error.message.includes('mongorestore: command not found')) {
      throw new Error(
        'MongoDB Database Tools not installed.\n' +
        'Install from: https://www.mongodb.com/try/download/database-tools'
      );
    }
    throw error;
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('  MongoDB Restore Script');
  console.log('═══════════════════════════════════════════\n');

  try {
    // Check DB_URL
    if (!DB_URL) {
      throw new Error('DB_URL not found in environment variables');
    }

    // List available backups
    const backups = listBackups();
    
    if (backups.length === 0) {
      throw new Error('No backups found. Run backup script first.');
    }

    console.log('📦 Available backups:\n');
    backups.forEach((backup, index) => {
      console.log(`${index + 1}. ${backup.name}`);
      console.log(`   Created: ${backup.time.toLocaleString()}\n`);
    });

    // Get backup to restore (from command line or use latest)
    let backupPath;
    const arg = process.argv[2];
    
    if (arg) {
      backupPath = path.join(BACKUP_DIR, arg);
      if (!fs.existsSync(backupPath)) {
        throw new Error(`Backup not found: ${arg}`);
      }
    } else {
      backupPath = backups[0].path;
      console.log(`Using latest backup: ${backups[0].name}\n`);
    }

    // Confirm restore
    const confirmed = await confirmRestore();
    
    if (!confirmed) {
      console.log('❌ Restore cancelled by user');
      process.exit(0);
    }

    // Perform restore
    await restoreBackup(backupPath);
    
    console.log('\n✅ Restore process completed!\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Restore failed:', error.message);
    console.error('\nTroubleshooting:');
    console.error('1. Install MongoDB Database Tools');
    console.error('2. Verify DB_URL in .env file');
    console.error('3. Ensure backup exists in backups/ directory');
    console.error('4. Check network connectivity to MongoDB\n');
    process.exit(1);
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { restoreBackup, listBackups };
