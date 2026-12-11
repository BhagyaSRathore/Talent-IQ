import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { useSession } from '../context/SessionContext';
import { useRole } from '../context/RoleContext';
import { sessionAPI, executionAPI } from '../config/api';
import { useSocket } from '../hooks/useSocket';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import CodeEditor from '../components/CodeEditor';
import OutputConsole from '../components/OutputConsole';
import VideoCall from '../components/VideoCall';
import ChatPanel from '../components/ChatPanel';
import { 
  Code2, 
  Users, 
  X, 
  ChevronLeft,
  ChevronRight,
  WifiOff,
  Wifi,
  LogOut,
  Video,
  MessageSquare,
  AlertCircle,
  Copy,
  Share2,
  Check
} from 'lucide-react';

const SessionRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: clerkUser } = useUser();
  const { currentSession, setCurrentSession, endSession } = useSession();
  const { isHost: userIsHost } = useRole(); // Get role from context
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  
  // Panel visibility
  const [showVideo, setShowVideo] = useState(true);
  const [showChat, setShowChat] = useState(true);
  
  // Code execution state
  const [executionOutput, setExecutionOutput] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionError, setExecutionError] = useState(null);
  const [stdin, setStdin] = useState('');

  // Socket connection
  const { socket, isConnected, participants } = useSocket(id, currentUser);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        setLoading(true);
        const response = await sessionAPI.getSessionById(id);
        const sessionData = response.data.session;
        setCurrentSession(sessionData);
        
        if (clerkUser) {
          const currentUserData = {
            _id: clerkUser.id,
            name: clerkUser.fullName || clerkUser.firstName || 'User',
            email: clerkUser.primaryEmailAddress?.emailAddress,
          };
          setCurrentUser(currentUserData);

          // Auto-join logic: Only for participants visiting via link
          // Check multiple ID formats to ensure accurate host detection
          const hostId = sessionData.host?._id || sessionData.host?.clerkId || sessionData.host;
          const participantId = sessionData.participant?._id || sessionData.participant?.clerkId || sessionData.participant;
          
          // Check if current user is the host (compare with Clerk ID)
          const isUserHost = 
            hostId === clerkUser.id || 
            hostId === `mock_${clerkUser.id}` ||
            sessionData.host?.clerkId === clerkUser.id;
          
          // Check if current user is already the participant
          const isUserParticipant = 
            participantId === clerkUser.id || 
            participantId === `mock_${clerkUser.id}` ||
            sessionData.participant?.clerkId === clerkUser.id;
          
          console.log('Session check:', {
            isUserHost,
            isUserParticipant,
            hostId,
            participantId,
            currentUserId: clerkUser.id,
            sessionStatus: sessionData.status
          });

          // Only auto-join if:
          // 1. User is NOT the host
          // 2. User is NOT already a participant
          // 3. Session is active
          // 4. User has Participant role (use role context)
          if (!isUserHost && !isUserParticipant && sessionData.status === 'active' && !userIsHost) {
            console.log('Auto-joining session as participant...');
            try {
              const joinResponse = await sessionAPI.joinSession(id);
              setCurrentSession(joinResponse.data.session);
              console.log('Successfully joined session');
            } catch (joinErr) {
              console.error('Failed to auto-join session:', joinErr);
              // Only show error if it's not a "host cannot join" error
              if (!joinErr.response?.data?.message?.includes('host')) {
                setError(joinErr.response?.data?.message || 'Failed to join session');
              }
            }
          } else if (isUserHost) {
            console.log('User is the host of this session - no auto-join needed');
          } else if (isUserParticipant) {
            console.log('User is already a participant in this session');
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch session');
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [id, setCurrentSession, clerkUser, userIsHost]);

  // Close share menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showShareMenu && !event.target.closest('.relative')) {
        setShowShareMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showShareMenu]);

  const handleEndSession = async () => {
    try {
      if (isHost) {
        // Host ends the session for everyone
        await endSession(id);
      } else {
        // Participant just leaves
        // Disconnect socket if connected
        if (socket) {
          socket.disconnect();
        }
      }
      setShowEndConfirm(false); // Close modal
      navigate('/dashboard');
    } catch {
      setError(isHost ? 'Failed to end session' : 'Failed to leave session');
      setShowEndConfirm(false); // Close modal even on error
    }
  };

  const handleCopyInviteLink = async () => {
    const inviteUrl = `${window.location.origin}/session/${id}`;
    
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 3000);
    } catch (err) {
      console.error('Failed to copy link:', err);
      // Fallback: create a temporary input element
      const tempInput = document.createElement('input');
      tempInput.value = inviteUrl;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 3000);
    }
  };

  const handleShareInvite = (platform) => {
    const inviteUrl = `${window.location.origin}/session/${id}`;
    const message = `Join my Talent IQ coding interview session: ${currentSession?.problem || 'Coding Session'}`;
    
    switch (platform) {
      case 'whatsapp': {
        const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message + '\n\n' + inviteUrl)}`;
        window.open(whatsappUrl, '_blank');
        break;
      }
      
      case 'email': {
        const emailSubject = encodeURIComponent('Talent IQ Interview Invitation');
        const emailBody = encodeURIComponent(
          `You're invited to join a coding interview session on Talent IQ!\n\n` +
          `Problem: ${currentSession?.problem || 'Coding Session'}\n` +
          `Difficulty: ${currentSession?.difficulty || 'Medium'}\n\n` +
          `Click the link below to join:\n${inviteUrl}\n\n` +
          `See you there!`
        );
        window.location.href = `mailto:?subject=${emailSubject}&body=${emailBody}`;
        break;
      }
      
      case 'native': {
        if (navigator.share) {
          navigator.share({
            title: 'Talent IQ Interview Invitation',
            text: message,
            url: inviteUrl,
          }).catch(err => console.log('Share cancelled', err));
        }
        break;
      }
      
      default:
        break;
    }
    
    setShowShareMenu(false);
  };

  const handleRunCode = async (code, language) => {
    setIsExecuting(true);
    setExecutionError(null);
    setExecutionOutput(null);

    try {
      const response = await executionAPI.runCode({
        code,
        language,
        stdin: stdin,
      });
      
      setExecutionOutput(response.data.output);
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Execution failed';
      setExecutionError(errorMessage);
      console.error('Code execution error:', err);
    } finally {
      setIsExecuting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner text="Loading session..." />
      </div>
    );
  }

  if (error || !currentSession) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="max-w-md w-full">
          <ErrorMessage message={error || 'Session not found'} />
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-4 w-full btn btn-secondary"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isHost = clerkUser?.id === currentSession.host?.clerkId;

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top Header */}
      <header className="flex-shrink-0 bg-surface border-b border-border px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Code2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="font-semibold text-text-primary">{currentSession.problem}</h1>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`badge badge-${currentSession.difficulty} text-xs`}>
                    {currentSession.difficulty}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Connection Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-elevated">
              {isConnected ? (
                <>
                  <Wifi className="h-4 w-4 text-success" />
                  <span className="text-sm font-medium text-success">Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 text-error" />
                  <span className="text-sm font-medium text-error">Disconnected</span>
                </>
              )}
            </div>

            {/* Participants Count */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-elevated">
              <Users className="h-4 w-4 text-text-secondary" />
              <span className="text-sm font-medium text-text-secondary">
                {participants.length + 1}/2
              </span>
            </div>

            {/* Panel Toggles */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowVideo(!showVideo)}
                className={`icon-btn ${showVideo ? 'bg-primary/10 text-primary' : ''}`}
                title={showVideo ? 'Hide video' : 'Show video'}
              >
                <Video className="h-4 w-4" />
              </button>
              <button
                onClick={() => setShowChat(!showChat)}
                className={`icon-btn ${showChat ? 'bg-primary/10 text-primary' : ''}`}
                title={showChat ? 'Hide chat' : 'Show chat'}
              >
                <MessageSquare className="h-4 w-4" />
              </button>
            </div>

            {/* Copy Invite Link (For Host Only Based on Role) */}
            {userIsHost && (
              <button
                onClick={handleCopyInviteLink}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
                title="Copy session link to share"
              >
                {linkCopied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            )}

            {/* End Session / Leave Session Button */}
            <button
              onClick={() => setShowEndConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>{isHost ? 'End Session' : 'Leave Session'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Invitation Banner - Only shown to host when waiting for participant */}
        {isHost && participants.length === 0 && (
          <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-4 shadow-lg z-10">
            <div className="max-w-6xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-white/20 rounded-lg">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Waiting for Participant...</h3>
                  <p className="text-sm text-blue-100">Share the invitation link to start the interview</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <button
                  onClick={handleCopyInviteLink}
                  className="flex items-center gap-2 px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 font-semibold transition-colors"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-5 w-5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-5 w-5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                
                <div className="relative">
                  <button
                    onClick={() => setShowShareMenu(!showShareMenu)}
                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-colors border border-white/30"
                  >
                    <Share2 className="h-5 w-5" />
                    <span>Share</span>
                  </button>

                  {showShareMenu && (
                    <div className="absolute top-full right-0 mt-2 bg-white rounded-lg shadow-xl overflow-hidden z-20 min-w-[200px]">
                      <button
                        onClick={() => handleShareInvite('whatsapp')}
                        className="w-full px-4 py-3 text-left text-sm hover:bg-gray-100 transition-colors flex items-center gap-3 text-gray-700"
                      >
                        <span className="text-xl">📱</span>
                        <span className="font-medium">WhatsApp</span>
                      </button>
                      <button
                        onClick={() => handleShareInvite('email')}
                        className="w-full px-4 py-3 text-left text-sm hover:bg-gray-100 transition-colors flex items-center gap-3 border-t border-gray-200 text-gray-700"
                      >
                        <span className="text-xl">📧</span>
                        <span className="font-medium">Email</span>
                      </button>
                      {navigator.share && (
                        <button
                          onClick={() => handleShareInvite('native')}
                          className="w-full px-4 py-3 text-left text-sm hover:bg-gray-100 transition-colors flex items-center gap-3 border-t border-gray-200 text-gray-700"
                        >
                          <span className="text-xl">🔗</span>
                          <span className="font-medium">More Options</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Left Panel - Video */}
        {showVideo && (
          <div className="w-80 flex-shrink-0 bg-sidebar border-r border-border flex flex-col">
            <div className="panel-header flex items-center justify-between">
              <h3 className="text-sm font-semibold text-text-primary">Video Call</h3>
              <button
                onClick={() => setShowVideo(false)}
                className="icon-btn"
                title="Close video panel"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <VideoCall
                sessionId={id}
                callId={currentSession.callId}
                user={currentUser}
                onLeave={() => {}}
              />
            </div>

            {/* Participants List */}
            <div className="panel-header border-t">
              <h4 className="text-xs font-semibold text-text-secondary mb-2">
                PARTICIPANTS ({participants.length + 1})
              </h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-text-primary">
                  <div className="w-2 h-2 bg-success rounded-full"></div>
                  <span className="font-medium">You</span>
                </div>
                {participants.map((p, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-text-primary">
                    <div className="w-2 h-2 bg-success rounded-full"></div>
                    <span>{p.userName}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Session Info & Invite Section */}
            {isHost && (
              <div className="panel-header border-t">
                <h4 className="text-xs font-semibold text-text-secondary mb-3">
                  SESSION INVITATION
                </h4>
                
                {/* Session ID */}
                <div className="mb-3 p-2 bg-surface-elevated rounded text-xs font-mono break-all">
                  <span className="text-text-secondary">ID: </span>
                  <span className="text-text-primary">{id}</span>
                </div>

                {/* Copy Link Button */}
                <button
                  onClick={handleCopyInviteLink}
                  className="w-full mb-2 flex items-center justify-center gap-2 px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors text-sm font-medium"
                >
                  {linkCopied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Invite Link</span>
                    </>
                  )}
                </button>

                {/* Share Button */}
                <div className="relative">
                  <button
                    onClick={() => setShowShareMenu(!showShareMenu)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-surface-elevated text-text-primary rounded-lg hover:bg-border transition-colors text-sm font-medium"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Share Invite</span>
                  </button>

                  {/* Share Menu Dropdown */}
                  {showShareMenu && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-surface border border-border rounded-lg shadow-lg overflow-hidden z-10">
                      <button
                        onClick={() => handleShareInvite('whatsapp')}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-surface-elevated transition-colors flex items-center gap-2"
                      >
                        <span>📱</span>
                        <span>WhatsApp</span>
                      </button>
                      <button
                        onClick={() => handleShareInvite('email')}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-surface-elevated transition-colors flex items-center gap-2 border-t border-border"
                      >
                        <span>📧</span>
                        <span>Email</span>
                      </button>
                      {navigator.share && (
                        <button
                          onClick={() => handleShareInvite('native')}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-surface-elevated transition-colors flex items-center gap-2 border-t border-border"
                        >
                          <span>🔗</span>
                          <span>More Options</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <p className="mt-3 text-xs text-text-secondary">
                  Share this link with the participant to join the session
                </p>
              </div>
            )}
          </div>
        )}

        {/* Center Panel - Code Editor */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="panel-header flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Code Editor</h3>
            <div className="flex items-center gap-2">
              {!showVideo && (
                <button
                  onClick={() => setShowVideo(true)}
                  className="icon-btn"
                  title="Show video panel"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <CodeEditor
              sessionId={id}
              socket={socket}
              currentUser={currentUser}
              onRunCode={handleRunCode}
            />
          </div>
        </div>

        {/* Right Panel - Output & Chat */}
        {showChat && (
          <div className="w-96 flex-shrink-0 bg-sidebar border-l border-border flex flex-col">
            {/* Output Console */}
            <div className="flex-1 min-h-0 flex flex-col border-b border-border">
              <div className="panel-header">
                <h3 className="text-sm font-semibold text-text-primary">Output</h3>
              </div>
              <div className="flex-1 min-h-0">
                <OutputConsole
                  output={executionOutput}
                  isLoading={isExecuting}
                  error={executionError}
                  stdinValue={stdin}
                  onStdinChange={setStdin}
                />
              </div>
            </div>

            {/* Chat Panel */}
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="panel-header flex items-center justify-between">
                <h3 className="text-sm font-semibold text-text-primary">Chat</h3>
                <button
                  onClick={() => setShowChat(false)}
                  className="icon-btn"
                  title="Close chat panel"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ChatPanel
                  sessionId={id}
                  callId={currentSession.callId}
                  user={currentUser}
                />
              </div>
            </div>
          </div>
        )}

        {/* Closed Chat Indicator */}
        {!showChat && (
          <button
            onClick={() => setShowChat(true)}
            className="fixed bottom-6 right-6 btn btn-primary shadow-xl"
            title="Show chat"
          >
            <MessageSquare className="h-5 w-5" />
            Show Chat
          </button>
        )}
      </div>

      {/* End/Leave Session Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card-elevated max-w-md w-full p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="p-3 bg-error/10 rounded-full">
                <AlertCircle className="h-6 w-6 text-error" />
              </div>
              <div className="flex-1">
                <h3 className="heading-4 mb-1">{isHost ? 'End Session?' : 'Leave Session?'}</h3>
                <p className="text-body text-sm">
                  {isHost 
                    ? 'This will disconnect all participants and cannot be undone.'
                    : 'You will be disconnected from this session and redirected to the dashboard.'}
                </p>
              </div>
              <button
                onClick={() => setShowEndConfirm(false)}
                className="icon-btn"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowEndConfirm(false)}
                className="flex-1 btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleEndSession}
                className="flex-1 btn btn-danger"
              >
                {isHost ? 'End Session' : 'Leave Session'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionRoom;

