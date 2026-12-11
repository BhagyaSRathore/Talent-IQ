import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { Link2, LogIn, Sparkles, TrendingUp, Clock, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { sessionAPI } from '../config/api';

const ParticipantDashboard = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [sessionLink, setSessionLink] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const extractSessionId = (link) => {
    try {
      // Handle various link formats
      // Format 1: http://localhost:5173/session/mock_session_123
      // Format 2: /session/mock_session_123
      // Format 3: mock_session_123
      
      const trimmedLink = link.trim();
      
      // Try to extract from full URL
      const urlMatch = trimmedLink.match(/\/session\/([^\/\?#]+)/);
      if (urlMatch) {
        return urlMatch[1];
      }
      
      // If it looks like a session ID directly
      if (trimmedLink.startsWith('mock_session_') || trimmedLink.match(/^[a-zA-Z0-9_-]+$/)) {
        return trimmedLink;
      }
      
      return null;
    } catch (err) {
      console.error('Error extracting session ID:', err);
      return null;
    }
  };

  const handleJoinSession = async (e) => {
    e.preventDefault();
    
    if (!sessionLink.trim()) {
      setError('Please enter a session link');
      return;
    }

    setError('');
    setSuccess('');
    setIsJoining(true);

    try {
      // Extract session ID from the link
      const sessionId = extractSessionId(sessionLink);
      
      console.log('Attempting to join session:', {
        originalLink: sessionLink,
        extractedSessionId: sessionId,
        userId: user?.id
      });
      
      if (!sessionId) {
        setError('Invalid session link format. Please check and try again.');
        setIsJoining(false);
        return;
      }

      // First, verify the session exists
      console.log('Fetching session details...');
      const sessionResponse = await sessionAPI.getSessionById(sessionId);
      const session = sessionResponse.data.session;

      console.log('Session details:', {
        sessionId: session._id,
        status: session.status,
        host: session.host,
        participant: session.participant
      });

      if (!session) {
        setError('Session not found. Please check the link and try again.');
        setIsJoining(false);
        return;
      }

      if (session.status !== 'active') {
        setError('This session is no longer active.');
        setIsJoining(false);
        return;
      }

      // Check if user is the host
      const hostClerkId = session.host?.clerkId || session.host?._id?.replace('mock_', '') || session.host;
      console.log('Host check:', {
        hostClerkId,
        currentUserClerkId: user.id,
        isHost: hostClerkId === user.id
      });

      if (hostClerkId === user.id) {
        setError('You are the host of this session. Please use the host dashboard.');
        setIsJoining(false);
        return;
      }

      // Try to join the session
      console.log('Calling joinSession API...');
      try {
        const joinResponse = await sessionAPI.joinSession(sessionId);
        console.log('Join response:', joinResponse.data);
        setSuccess('Successfully joined session! Redirecting...');
        
        // Redirect to session room after a brief delay
        setTimeout(() => {
          navigate(`/session/${sessionId}`);
        }, 1000);
      } catch (joinError) {
        console.error('Join API error:', {
          status: joinError.response?.status,
          message: joinError.response?.data?.message,
          fullError: joinError
        });

        // Handle specific join errors
        if (joinError.response?.status === 409) {
          setError('Session is already full. Only 2 participants are allowed.');
        } else if (joinError.response?.status === 400) {
          const errorMsg = joinError.response?.data?.message || 'Unable to join session.';
          setError(errorMsg);
        } else if (joinError.response?.status === 404) {
          setError('Session not found. The link may be invalid or the session has been deleted.');
        } else {
          // For other errors, try navigating anyway (user might already be in session)
          console.log('Join API failed but session exists. Attempting navigation...');
          setSuccess('Connecting to session...');
          setTimeout(() => {
            navigate(`/session/${sessionId}`);
          }, 500);
        }
      }
    } catch (err) {
      console.error('Error in join session flow:', {
        error: err,
        response: err.response,
        message: err.message
      });
      
      const errorMessage = err.response?.data?.message || err.message || 'Failed to join session. Please check the link and try again.';
      setError(errorMessage);
    } finally {
      setIsJoining(false);
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setSessionLink(text);
      setError('');
    } catch (err) {
      console.error('Failed to read clipboard:', err);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Welcome Section */}
        <div className="relative overflow-hidden">
          <div className="card-elevated p-8 bg-gradient-to-br from-purple-500/10 via-pink-500/5 to-transparent border-purple-500/20">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-purple-500" />
                <span className="text-sm font-semibold text-purple-500 uppercase tracking-wide">
                  Participant Dashboard
                </span>
              </div>
              <h1 className="heading-2 mb-2">
                Hello, {user?.firstName || 'Developer'}! 👋
              </h1>
              <p className="text-body max-w-2xl">
                Ready to join an interview session? Paste the session link shared by your host below to get started.
              </p>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl -z-0"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500/5 rounded-full blur-3xl -z-0"></div>
          </div>
        </div>

        {/* Join Session Card */}
        <div className="card-elevated p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-primary/10 rounded-xl">
              <Link2 className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-text-primary">Join a Session</h2>
              <p className="text-text-secondary text-sm">Enter the session link provided by your host</p>
            </div>
          </div>

          <form onSubmit={handleJoinSession} className="space-y-6">
            {/* Input Field */}
            <div>
              <label htmlFor="sessionLink" className="block text-sm font-semibold text-text-primary mb-3">
                Session Link
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="sessionLink"
                  value={sessionLink}
                  onChange={(e) => {
                    setSessionLink(e.target.value);
                    setError('');
                    setSuccess('');
                  }}
                  placeholder="Paste your session link here (e.g., http://localhost:5173/session/mock_session_123)"
                  className="input-field pr-24"
                  disabled={isJoining}
                />
                <button
                  type="button"
                  onClick={handlePaste}
                  className="absolute right-2 top-1/2 -translate-y-1/2 btn btn-sm btn-ghost text-primary"
                  disabled={isJoining}
                >
                  Paste
                </button>
              </div>
              <p className="text-xs text-text-tertiary mt-2">
                💡 The host will share this link with you
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-4 bg-error/10 border border-error/20 rounded-xl">
                <AlertCircle className="h-5 w-5 text-error flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-error mb-1">Unable to Join</p>
                  <p className="text-sm text-error/80">{error}</p>
                </div>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="flex items-start gap-3 p-4 bg-success/10 border border-success/20 rounded-xl">
                <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-success mb-1">Success!</p>
                  <p className="text-sm text-success/80">{success}</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!sessionLink.trim() || isJoining}
              className={`w-full btn btn-lg ${
                sessionLink.trim() && !isJoining
                  ? 'btn-primary'
                  : 'bg-surface-elevated text-text-tertiary cursor-not-allowed'
              }`}
            >
              {isJoining ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Joining Session...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  <span>Join Session</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          <StatCard
            icon={<TrendingUp className="h-6 w-6" />}
            title="Sessions Joined"
            value="0"
            description="Total collaborative sessions"
            color="purple"
          />
          <StatCard
            icon={<Clock className="h-6 w-6" />}
            title="Practice Time"
            value="0h"
            description="Total interview practice"
            color="pink"
          />
        </div>

        {/* Help Card */}
        <div className="card p-6 bg-gradient-to-br from-blue-500/5 to-purple-500/5">
          <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">
            <span className="text-2xl">📝</span>
            How to Join a Session
          </h3>
          <ol className="space-y-3 text-sm text-text-secondary">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold">
                1
              </span>
              <span>Wait for the host to create a session and share the link with you</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold">
                2
              </span>
              <span>Copy the session link from your email, chat, or messaging app</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold">
                3
              </span>
              <span>Paste the link in the input field above and click "Join Session"</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold">
                4
              </span>
              <span>You'll automatically enter the same session room as the host</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, title, value, description, color }) => {
  const colorClasses = {
    purple: 'text-purple-500 bg-purple-500/10',
    pink: 'text-pink-500 bg-pink-500/10',
  };

  return (
    <div className="card-hover p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-small mb-2">{title}</p>
          <p className="text-4xl font-bold text-text-primary mb-1">{value}</p>
          <p className="text-small">{description}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default ParticipantDashboard;
