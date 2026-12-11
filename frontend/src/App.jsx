import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ClerkProvider, SignedIn, SignedOut, RedirectToSignIn, SignIn, SignUp } from '@clerk/clerk-react';
import { SessionProvider } from './context/SessionContext';
import { ThemeProvider } from './context/ThemeContext';
import { RoleProvider, useRole } from './context/RoleContext';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import ParticipantDashboard from './pages/ParticipantDashboard';
import RoleSelection from './pages/RoleSelection';
import Profile from './pages/Profile';
import Sessions from './pages/Sessions';
import CreateSession from './pages/CreateSession';
import SessionRoom from './pages/SessionRoom';
import History from './pages/History';
import Problems from './pages/Problems';
import ProblemDetail from './pages/ProblemDetail';

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Protected Route Component with Role Check
const ProtectedRoute = ({ children }) => {
  return (
    <>
      <SignedIn>{children}</SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
};

// Role-Based Dashboard Router
const DashboardRouter = () => {
  const { role, loading, isHost, isParticipant } = useRole();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!role) {
    return <Navigate to="/role-selection" replace />;
  }

  if (isHost) {
    return <Dashboard />;
  }

  if (isParticipant) {
    return <ParticipantDashboard />;
  }

  return <Navigate to="/role-selection" replace />;
};

// Host-Only Route Component
const HostOnlyRoute = ({ children }) => {
  const { isHost, loading } = useRole();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isHost) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="card max-w-md p-8 text-center">
          <div className="w-16 h-16 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🚫</span>
          </div>
          <h2 className="text-2xl font-bold mb-2 text-text-primary">Access Denied</h2>
          <p className="text-text-secondary mb-6">
            Only hosts can access this page. Please switch to a host role to create sessions.
          </p>
          <button
            onClick={() => window.history.back()}
            className="btn btn-primary"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return children;
};

function App() {
  if (!clerkPubKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="card p-8 max-w-md text-center">
          <h2 className="heading-3 mb-4">⚠️ Configuration Required</h2>
          <p className="text-body mb-4">
            Please add your Clerk Publishable Key to the <code className="code-inline">.env</code> file:
          </p>
          <pre className="bg-code-bg p-4 rounded-lg text-left text-sm overflow-x-auto border border-border">
            VITE_CLERK_PUBLISHABLE_KEY=your_key_here
          </pre>
          <p className="text-small mt-4">
            Get your key from <a href="https://clerk.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">clerk.com</a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ClerkProvider publishableKey={clerkPubKey}>
          <RoleProvider>
            <SessionProvider>
              <Router>
                <div className="min-h-screen bg-background">
                  {/* Skip to main content for keyboard navigation */}
                  <a href="#main-content" className="skip-link">
                    Skip to main content
                  </a>
                  
                  <Navbar />
                  
                  <main id="main-content">
                    <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route
                      path="/sign-in/*"
                      element={
                        <div className="min-h-screen flex items-center justify-center py-12 px-4">
                          <SignIn routing="path" path="/sign-in" />
                        </div>
                      }
                    />
                    <Route
                      path="/sign-up/*"
                      element={
                        <div className="min-h-screen flex items-center justify-center py-12 px-4">
                          <SignUp routing="path" path="/sign-up" />
                        </div>
                      }
                    />

                    {/* Role Selection Route */}
                    <Route
                      path="/role-selection"
                      element={
                        <ProtectedRoute>
                          <RoleSelection />
                        </ProtectedRoute>
                      }
                    />

                    {/* Profile Route */}
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />

                    {/* Protected Routes - Role-Based Dashboard */}
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardRouter />
                        </ProtectedRoute>
                      }
                    />
                    
                    {/* Host-Only Routes */}
                    <Route
                      path="/create-session"
                      element={
                        <ProtectedRoute>
                          <HostOnlyRoute>
                            <CreateSession />
                          </HostOnlyRoute>
                        </ProtectedRoute>
                      }
                    />
                    
                    {/* Shared Routes (Both Host and Participant) */}
                    <Route
                      path="/sessions"
                      element={
                        <ProtectedRoute>
                          <Sessions />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/session/:id"
                      element={
                        <ProtectedRoute>
                          <SessionRoom />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/history"
                      element={
                        <ProtectedRoute>
                          <History />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/problems"
                      element={
                        <ProtectedRoute>
                          <Problems />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/problems/:slug"
                      element={
                        <ProtectedRoute>
                          <ProblemDetail />
                        </ProtectedRoute>
                      }
                    />

                    {/* Catch all */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                  </main>
                </div>
              </Router>
            </SessionProvider>
          </RoleProvider>
        </ClerkProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
