/**
 * Sentry Error Tracking Configuration
 * 
 * Setup Instructions:
 * 1. Sign up at https://sentry.io
 * 2. Create a new project (Node.js/Express)
 * 3. Copy the DSN (Data Source Name)
 * 4. Add to .env: SENTRY_DSN=your_sentry_dsn_here
 * 5. Install: npm install @sentry/node @sentry/profiling-node
 */

let Sentry = null;
let sentryEnabled = false;

/**
 * Initialize Sentry
 */
export function initSentry(app) {
  // Check if Sentry DSN is configured
  if (!process.env.SENTRY_DSN) {
    console.log('ℹ️  Sentry error tracking not configured (optional)');
    return;
  }

  // Only enable in production or staging
  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'staging') {
    console.log('ℹ️  Sentry disabled in development mode');
    return;
  }

  try {
    // Dynamically import Sentry (allows app to run without it installed)
    Sentry = require('@sentry/node');
    const { ProfilingIntegration } = require('@sentry/profiling-node');

    // Initialize Sentry
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      
      // Set sample rate for performance monitoring
      // 1.0 = 100% of transactions, 0.1 = 10%
      tracesSampleRate: process.env.SENTRY_TRACES_SAMPLE_RATE 
        ? parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE) 
        : 0.1,
      
      // Profiling (optional, requires paid plan)
      profilesSampleRate: 0.1,
      
      integrations: [
        // Express integration for better error context
        new Sentry.Integrations.Http({ tracing: true }),
        new Sentry.Integrations.Express({ app }),
        // Performance profiling
        new ProfilingIntegration(),
      ],

      // Filter out sensitive data
      beforeSend(event, hint) {
        // Don't send if explicitly disabled
        if (process.env.SENTRY_ENABLED === 'false') {
          return null;
        }

        // Filter sensitive data from request
        if (event.request) {
          // Remove sensitive headers
          if (event.request.headers) {
            delete event.request.headers.authorization;
            delete event.request.headers.cookie;
            delete event.request.headers['x-api-key'];
          }

          // Remove sensitive query parameters
          if (event.request.query_string) {
            event.request.query_string = event.request.query_string
              .replace(/password=[^&]*/g, 'password=[REDACTED]')
              .replace(/token=[^&]*/g, 'token=[REDACTED]')
              .replace(/api_key=[^&]*/g, 'api_key=[REDACTED]');
          }
        }

        // Filter sensitive data from extra context
        if (event.extra) {
          if (event.extra.env) {
            delete event.extra.env.JWT_SECRET;
            delete event.extra.env.DB_URL;
            delete event.extra.env.CLERK_SECRET_KEY;
            delete event.extra.env.STREAM_API_SECRET;
            delete event.extra.env.RAPIDAPI_KEY;
          }
        }

        return event;
      },

      // Ignore certain errors
      ignoreErrors: [
        // Browser errors
        'ResizeObserver loop limit exceeded',
        'Non-Error promise rejection captured',
        
        // Network errors
        'Network request failed',
        'Failed to fetch',
        
        // Client errors (4xx status codes)
        'Request failed with status code 4',
        
        // Known non-critical errors
        'Connection timeout',
      ],
    });

    sentryEnabled = true;
    console.log('✅ Sentry error tracking initialized');

    return Sentry;
  } catch (error) {
    console.warn('⚠️  Sentry initialization failed:', error.message);
    console.warn('   Install with: npm install @sentry/node @sentry/profiling-node');
    return null;
  }
}

/**
 * Request handler middleware (must be first)
 */
export function sentryRequestHandler() {
  if (sentryEnabled && Sentry) {
    return Sentry.Handlers.requestHandler();
  }
  return (req, res, next) => next();
}

/**
 * Tracing handler middleware (after request handler)
 */
export function sentryTracingHandler() {
  if (sentryEnabled && Sentry) {
    return Sentry.Handlers.tracingHandler();
  }
  return (req, res, next) => next();
}

/**
 * Error handler middleware (must be before other error handlers)
 */
export function sentryErrorHandler() {
  if (sentryEnabled && Sentry) {
    return Sentry.Handlers.errorHandler({
      shouldHandleError(error) {
        // Capture all errors
        return true;
      },
    });
  }
  return (err, req, res, next) => next(err);
}

/**
 * Capture exception manually
 */
export function captureException(error, context = {}) {
  if (sentryEnabled && Sentry) {
    Sentry.captureException(error, {
      extra: context,
    });
  } else {
    console.error('Error (Sentry not configured):', error);
  }
}

/**
 * Capture message
 */
export function captureMessage(message, level = 'info', context = {}) {
  if (sentryEnabled && Sentry) {
    Sentry.captureMessage(message, {
      level,
      extra: context,
    });
  } else {
    console.log(`[${level.toUpperCase()}] ${message}`, context);
  }
}

/**
 * Set user context for error tracking
 */
export function setUser(user) {
  if (sentryEnabled && Sentry) {
    Sentry.setUser({
      id: user.id || user._id,
      email: user.email,
      username: user.name || user.username,
    });
  }
}

/**
 * Clear user context
 */
export function clearUser() {
  if (sentryEnabled && Sentry) {
    Sentry.setUser(null);
  }
}

/**
 * Add breadcrumb (trail of events leading to error)
 */
export function addBreadcrumb(message, category = 'custom', level = 'info', data = {}) {
  if (sentryEnabled && Sentry) {
    Sentry.addBreadcrumb({
      message,
      category,
      level,
      data,
      timestamp: Date.now() / 1000,
    });
  }
}

/**
 * Set custom tag for filtering errors
 */
export function setTag(key, value) {
  if (sentryEnabled && Sentry) {
    Sentry.setTag(key, value);
  }
}

/**
 * Set custom context
 */
export function setContext(name, context) {
  if (sentryEnabled && Sentry) {
    Sentry.setContext(name, context);
  }
}

/**
 * Flush events (useful before shutdown)
 */
export async function flush(timeout = 2000) {
  if (sentryEnabled && Sentry) {
    try {
      await Sentry.flush(timeout);
      console.log('✅ Sentry events flushed');
    } catch (error) {
      console.error('Failed to flush Sentry events:', error);
    }
  }
}

/**
 * Check if Sentry is enabled
 */
export function isSentryEnabled() {
  return sentryEnabled;
}

// Export Sentry instance for advanced usage
export { Sentry };
