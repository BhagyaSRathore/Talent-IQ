/**
 * Sentry Error Tracking for Frontend
 * 
 * Setup Instructions:
 * 1. Use the same Sentry project as backend (or create separate)
 * 2. Get the React/Browser DSN
 * 3. Add to .env: VITE_SENTRY_DSN=your_sentry_dsn_here
 * 4. Install: npm install @sentry/react
 */

let Sentry = null;
let sentryEnabled = false;

/**
 * Initialize Sentry for React
 */
export function initSentry() {
  // Check if Sentry DSN is configured
  if (!import.meta.env.VITE_SENTRY_DSN) {
    console.log('ℹ️  Sentry error tracking not configured (optional)');
    return;
  }

  // Only enable in production
  if (import.meta.env.DEV) {
    console.log('ℹ️  Sentry disabled in development mode');
    return;
  }

  try {
    // Dynamically import Sentry
    Sentry = require('@sentry/react');

    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      environment: import.meta.env.MODE || 'development',
      
      // Performance monitoring
      integrations: [
        new Sentry.BrowserTracing({
          // Track React Router navigation
          routingInstrumentation: Sentry.reactRouterV6Instrumentation(
            React.useEffect,
            useLocation,
            useNavigationType,
            createRoutesFromChildren,
            matchRoutes
          ),
        }),
        new Sentry.Replay({
          // Session replay for debugging
          maskAllText: true,
          blockAllMedia: true,
        }),
      ],

      // Performance monitoring sample rate
      tracesSampleRate: 0.1, // 10% of transactions

      // Session replay sample rate
      replaysSessionSampleRate: 0.1, // 10% of sessions
      replaysOnErrorSampleRate: 1.0, // 100% of sessions with errors

      // Filter sensitive data
      beforeSend(event, hint) {
        // Don't send authentication errors (expected)
        if (event.message?.includes('Unauthorized') || event.message?.includes('401')) {
          return null;
        }

        // Filter sensitive data from breadcrumbs
        if (event.breadcrumbs) {
          event.breadcrumbs = event.breadcrumbs.map(breadcrumb => {
            if (breadcrumb.data) {
              delete breadcrumb.data.password;
              delete breadcrumb.data.token;
              delete breadcrumb.data.authorization;
            }
            return breadcrumb;
          });
        }

        return event;
      },

      // Ignore certain errors
      ignoreErrors: [
        // Browser extensions
        'ResizeObserver loop',
        'Extension context invalidated',
        
        // Network errors (handled by app)
        'Network Error',
        'Failed to fetch',
        'Load failed',
        
        // React errors (handled by error boundaries)
        'ChunkLoadError',
        
        // Known non-critical
        'Non-Error promise rejection',
      ],
    });

    sentryEnabled = true;
    console.log('✅ Sentry initialized');
    return Sentry;
  } catch (error) {
    console.warn('⚠️  Sentry not installed:', error.message);
    console.warn('   Install with: npm install @sentry/react');
    return null;
  }
}

/**
 * Capture exception
 */
export function captureException(error, context = {}) {
  if (sentryEnabled && Sentry) {
    Sentry.captureException(error, {
      extra: context,
    });
  } else {
    console.error('Error:', error, context);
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
 * Set user context
 */
export function setUser(user) {
  if (sentryEnabled && Sentry) {
    Sentry.setUser({
      id: user.id,
      email: user.primaryEmailAddress?.emailAddress,
      username: user.fullName || user.username,
    });
  }
}

/**
 * Clear user
 */
export function clearUser() {
  if (sentryEnabled && Sentry) {
    Sentry.setUser(null);
  }
}

/**
 * Add breadcrumb
 */
export function addBreadcrumb(message, category = 'custom', data = {}) {
  if (sentryEnabled && Sentry) {
    Sentry.addBreadcrumb({
      message,
      category,
      data,
      timestamp: Date.now() / 1000,
    });
  }
}

/**
 * Set tag
 */
export function setTag(key, value) {
  if (sentryEnabled && Sentry) {
    Sentry.setTag(key, value);
  }
}

/**
 * Error Boundary wrapper component
 * Usage: <SentryErrorBoundary><App /></SentryErrorBoundary>
 */
export function SentryErrorBoundary({ children, fallback }) {
  if (sentryEnabled && Sentry) {
    return (
      <Sentry.ErrorBoundary fallback={fallback} showDialog>
        {children}
      </Sentry.ErrorBoundary>
    );
  }
  return children;
}

/**
 * Check if Sentry is enabled
 */
export function isSentryEnabled() {
  return sentryEnabled;
}

export { Sentry };
