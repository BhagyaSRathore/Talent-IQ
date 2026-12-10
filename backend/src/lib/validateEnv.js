/**
 * Environment Variable Validation
 * Validates required environment variables on server startup
 */

const ENV_VARS = {
  // Critical - Server won't start without these
  CRITICAL: [
    'DB_URL',
    'JWT_SECRET',
  ],
  
  // Important - Server will start but features won't work
  IMPORTANT: [
    'CLERK_PUBLISHABLE_KEY',
    'CLERK_SECRET_KEY',
    'CLIENT_URL',
  ],
  
  // Optional - Server works without these but features are limited
  OPTIONAL: [
    'STREAM_API_KEY',
    'STREAM_API_SECRET',
    'RAPIDAPI_KEY',
    'JUDGE0_API_KEY',
    'SENTRY_DSN',
    'INNGEST_EVENT_KEY',
    'INNGEST_SIGNING_KEY',
  ],
};

/**
 * Validate environment variables
 * @returns {Object} Validation result with status and messages
 */
export function validateEnv() {
  const results = {
    critical: { missing: [], present: [] },
    important: { missing: [], present: [] },
    optional: { missing: [], present: [] },
    warnings: [],
  };

  // Check critical variables
  ENV_VARS.CRITICAL.forEach(key => {
    if (!process.env[key] || process.env[key].trim() === '') {
      results.critical.missing.push(key);
    } else {
      results.critical.present.push(key);
    }
  });

  // Check important variables
  ENV_VARS.IMPORTANT.forEach(key => {
    if (!process.env[key] || process.env[key].trim() === '') {
      results.important.missing.push(key);
    } else {
      results.important.present.push(key);
    }
  });

  // Check optional variables
  ENV_VARS.OPTIONAL.forEach(key => {
    if (!process.env[key] || process.env[key].trim() === '') {
      results.optional.missing.push(key);
    } else {
      results.optional.present.push(key);
    }
  });

  // Validate specific values
  validateSpecificValues(results);

  return results;
}

/**
 * Validate specific environment variable values
 */
function validateSpecificValues(results) {
  // Validate JWT_SECRET length
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    results.warnings.push('JWT_SECRET should be at least 32 characters for security');
  }

  // Validate DB_URL format
  if (process.env.DB_URL && !process.env.DB_URL.startsWith('mongodb')) {
    results.warnings.push('DB_URL should start with mongodb:// or mongodb+srv://');
  }

  // Validate Clerk keys format
  if (process.env.CLERK_PUBLISHABLE_KEY) {
    if (process.env.NODE_ENV === 'production' && !process.env.CLERK_PUBLISHABLE_KEY.startsWith('pk_live_')) {
      results.warnings.push('Using test Clerk keys in production (should use pk_live_...)');
    }
    if (process.env.CLERK_PUBLISHABLE_KEY === 'your_clerk_publishable_key') {
      results.warnings.push('Clerk keys appear to be placeholder values');
    }
  }

  // Check for placeholder values
  const placeholders = [
    { key: 'STREAM_API_KEY', placeholder: 'your_stream_api_key' },
    { key: 'RAPIDAPI_KEY', placeholder: 'your_rapidapi_key' },
  ];

  placeholders.forEach(({ key, placeholder }) => {
    if (process.env[key] === placeholder) {
      results.warnings.push(`${key} appears to be a placeholder value`);
    }
  });

  // Validate CLIENT_URL format
  if (process.env.CLIENT_URL && !process.env.CLIENT_URL.startsWith('http')) {
    results.warnings.push('CLIENT_URL should start with http:// or https://');
  }
}

/**
 * Print validation results to console
 */
export function printValidationResults(results) {
  console.log('\n' + '='.repeat(60));
  console.log('🔍 Environment Variable Validation');
  console.log('='.repeat(60));

  // Critical variables
  if (results.critical.missing.length > 0) {
    console.error('\n❌ CRITICAL - Missing required variables:');
    results.critical.missing.forEach(key => {
      console.error(`   ✗ ${key}`);
    });
  } else {
    console.log('\n✅ CRITICAL - All required variables present:');
    results.critical.present.forEach(key => {
      console.log(`   ✓ ${key}`);
    });
  }

  // Important variables
  if (results.important.missing.length > 0) {
    console.warn('\n⚠️  IMPORTANT - Missing recommended variables:');
    results.important.missing.forEach(key => {
      console.warn(`   ✗ ${key}`);
    });
  } else {
    console.log('\n✅ IMPORTANT - All recommended variables present:');
    results.important.present.forEach(key => {
      console.log(`   ✓ ${key}`);
    });
  }

  // Optional variables
  if (results.optional.missing.length > 0) {
    console.log('\n📝 OPTIONAL - Missing optional variables:');
    results.optional.missing.forEach(key => {
      console.log(`   ○ ${key} (feature will be limited)`);
    });
  }

  if (results.optional.present.length > 0) {
    console.log('\n✅ OPTIONAL - Present optional variables:');
    results.optional.present.forEach(key => {
      console.log(`   ✓ ${key}`);
    });
  }

  // Warnings
  if (results.warnings.length > 0) {
    console.warn('\n⚠️  WARNINGS:');
    results.warnings.forEach(warning => {
      console.warn(`   • ${warning}`);
    });
  }

  console.log('\n' + '='.repeat(60));
}

/**
 * Check if server should start based on validation results
 */
export function shouldStartServer(results) {
  const isProduction = process.env.NODE_ENV === 'production';

  // In production, require all critical and important variables
  if (isProduction) {
    if (results.critical.missing.length > 0) {
      console.error('\n💥 Cannot start server in production - critical variables missing\n');
      return false;
    }
    
    if (results.important.missing.length > 0) {
      console.error('\n💥 Cannot start server in production - important variables missing');
      console.error('Authentication and core features require these variables\n');
      return false;
    }
  }

  // In development, only require critical variables
  if (results.critical.missing.length > 0) {
    console.error('\n💥 Cannot start server - critical variables missing');
    console.error('Please add these to your .env file\n');
    return false;
  }

  // Warn in development but allow startup
  if (results.important.missing.length > 0 && !isProduction) {
    console.warn('\n⚠️  Starting server with missing important variables');
    console.warn('Some features (authentication, real-time collaboration) may not work');
    console.warn('Add these to .env for full functionality\n');
  }

  return true;
}

/**
 * Main validation function to be called on server startup
 */
export function validateEnvironment() {
  const results = validateEnv();
  printValidationResults(results);
  
  const shouldStart = shouldStartServer(results);
  
  if (!shouldStart) {
    console.error('\n📖 Setup Instructions:');
    console.error('   1. Copy backend/.env.example to backend/.env');
    console.error('   2. Fill in the required values');
    console.error('   3. See README.md for detailed setup guide\n');
    process.exit(1);
  }

  // Print startup success message
  console.log('\n✅ Environment validation passed - Starting server...\n');
  
  return results;
}

/**
 * Get feature availability based on environment
 */
export function getFeatureAvailability() {
  return {
    codeExecution: !!(process.env.RAPIDAPI_KEY || process.env.JUDGE0_API_KEY),
    videoChat: !!(process.env.STREAM_API_KEY && process.env.STREAM_API_SECRET),
    authentication: !!(process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY),
    errorTracking: !!process.env.SENTRY_DSN,
    backgroundJobs: !!(process.env.INNGEST_EVENT_KEY && process.env.INNGEST_SIGNING_KEY),
  };
}

/**
 * Print feature availability
 */
export function printFeatureAvailability() {
  const features = getFeatureAvailability();
  
  console.log('\n📋 Feature Availability:');
  console.log('   ' + (features.authentication ? '✓' : '✗') + ' Authentication (Clerk)');
  console.log('   ' + (features.videoChat ? '✓' : '✗') + ' Video & Chat (Stream)');
  console.log('   ' + (features.codeExecution ? '✓' : '✗') + ' Code Execution (Judge0)');
  console.log('   ' + (features.errorTracking ? '✓' : '○') + ' Error Tracking (Sentry)');
  console.log('   ' + (features.backgroundJobs ? '✓' : '○') + ' Background Jobs (Inngest)');
  console.log('');
}
