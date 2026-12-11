import { useEffect, useState } from 'react';
import {
  StreamVideo,
  StreamVideoClient,
} from '@stream-io/video-react-sdk';
import '@stream-io/video-react-sdk/dist/css/styles.css';
import { 
  StreamCall,
  SpeakerLayout,
  ParticipantView,
  CallControls,
  useCall,
  useCallStateHooks,
} from '@stream-io/video-react-sdk';
import { chatAPI } from '../config/api';
import { Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, Users, Loader2 } from 'lucide-react';

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const VideoCallUI = ({ onLeave }) => {
  const call = useCall();
  const { useLocalParticipant, useParticipants, useCallCallingState } = useCallStateHooks();
  const localParticipant = useLocalParticipant();
  const participants = useParticipants();
  const callingState = useCallCallingState();
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);

  // Update mic/camera state when call state changes
  useEffect(() => {
    if (call) {
      setIsMicOn(call.microphone.state.status === 'enabled');
      setIsCameraOn(call.camera.state.status === 'enabled');
    }
  }, [call]);

  const toggleMic = async () => {
    if (call) {
      await call.microphone.toggle();
      setIsMicOn(call.microphone.state.status === 'enabled');
    }
  };

  const toggleCamera = async () => {
    if (call) {
      await call.camera.toggle();
      setIsCameraOn(call.camera.state.status === 'enabled');
    }
  };

  const leaveCall = async () => {
    if (call) {
      await call.leave();
    }
    if (onLeave) {
      onLeave();
    }
  };

  // Filter out local participant to get only remote participants
  const remoteParticipants = participants.filter(
    p => p.userId !== localParticipant?.userId
  );

  // Total count includes local + remote
  const totalParticipants = localParticipant ? remoteParticipants.length + 1 : participants.length;

  // Debug logging
  useEffect(() => {
    if (callingState === 'joined') {
      console.log('📹 Video Call State:', {
        localParticipant: localParticipant ? {
          userId: localParticipant.userId,
          name: localParticipant.name,
          sessionId: localParticipant.sessionId,
        } : null,
        remoteParticipants: remoteParticipants.map(p => ({
          userId: p.userId,
          name: p.name,
          sessionId: p.sessionId,
        })),
        totalParticipants,
      });
    }
  }, [callingState, localParticipant, remoteParticipants, totalParticipants]);

  return (
    <div className="h-full flex flex-col bg-slate-950">
      {/* Video Layout with explicit participant rendering */}
      <div className="flex-1 relative overflow-hidden rounded-lg bg-slate-900">
        {callingState === 'joined' ? (
          <div className="h-full flex flex-col gap-2 p-2">
            {/* Local Participant (You) */}
            {localParticipant && (
              <div className="flex-1 relative bg-slate-800 rounded-lg overflow-hidden">
                <ParticipantView 
                  participant={localParticipant}
                  muteAudio={!isMicOn}
                />
                <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium text-white">
                  You (Local)
                </div>
              </div>
            )}
            
            {/* Remote Participants */}
            {remoteParticipants.length > 0 ? (
              remoteParticipants.map((participant) => (
                <div key={participant.sessionId} className="flex-1 relative bg-slate-800 rounded-lg overflow-hidden">
                  <ParticipantView 
                    participant={participant}
                  />
                  <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium text-white">
                    {participant.name || participant.userId} (Remote)
                  </div>
                </div>
              ))
            ) : (
              <div className="flex-1 flex items-center justify-center bg-slate-800 rounded-lg">
                <div className="text-center">
                  <Users className="h-12 w-12 text-slate-600 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm">Waiting for other participant...</p>
                  <p className="text-slate-500 text-xs mt-1">Share the session link to invite</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="h-8 w-8 text-blue-400 animate-spin mx-auto mb-2" />
              <p className="text-slate-400 text-sm">
                {callingState === 'joining' ? 'Joining call...' : 'Connecting...'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Enhanced Custom Controls */}
      <div className="bg-slate-900/80 backdrop-blur-sm border-t border-slate-800 px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <div className="p-1.5 bg-slate-800 rounded-lg">
              <Users className="h-4 w-4" />
            </div>
            <span className="font-semibold">
              {totalParticipants} <span className="text-slate-500">participant{totalParticipants !== 1 ? 's' : ''}</span>
            </span>
            {remoteParticipants.length > 0 && (
              <span className="text-xs text-green-400">
                • {remoteParticipants.length} remote
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleMic}
              disabled={!call}
              className={`p-3.5 rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                isMicOn
                  ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                  : 'bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white'
              }`}
              title={isMicOn ? 'Mute' : 'Unmute'}
            >
              {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </button>

            <button
              onClick={toggleCamera}
              disabled={!call}
              className={`p-3.5 rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                isCameraOn
                  ? 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                  : 'bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white'
              }`}
              title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
            >
              {isCameraOn ? <VideoIcon className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            </button>

            <button
              onClick={leaveCall}
              disabled={!call}
              className="p-3.5 rounded-xl bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              title="Leave call"
            >
              <PhoneOff className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const VideoCall = ({ sessionId, callId, user, onLeave }) => {
  const [client, setClient] = useState(null);
  const [call, setCall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeCall = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check if Stream is configured
        if (!STREAM_API_KEY || STREAM_API_KEY === 'your_stream_api_key_here') {
          throw new Error('Stream SDK not configured. Please add VITE_STREAM_API_KEY to your .env file.');
        }

        // Get Stream token from backend
        const tokenResponse = await chatAPI.getStreamToken();
        const { token, userId, userName, userImage } = tokenResponse.data;

        // Check for mock token
        if (token === 'mock_token') {
          throw new Error('Stream API keys not configured on server. Please configure STREAM_API_KEY and STREAM_API_SECRET in backend/.env');
        }

        // Initialize Stream Video client
        const videoClient = new StreamVideoClient({
          apiKey: STREAM_API_KEY,
          user: {
            id: userId,
            name: userName || user?.name || 'User',
            image: userImage || user?.profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(userName || user?.name || 'User')}`,
          },
          token,
        });

        setClient(videoClient);

        // Join or create call - simplified approach
        const videoCall = videoClient.call('default', callId);
        
        // First, try to get the call or create it
        await videoCall.getOrCreate({
          data: {
            members: [{ user_id: userId }],
          },
        });
        
        // Then join with minimal settings
        await videoCall.join();
        
        console.log('✅ Joined video call:', callId);
        console.log('User ID:', userId);
        console.log('User Name:', userName);
        
        setCall(videoCall);
      } catch (err) {
        console.error('Error initializing video call:', err);
        
        // Provide more specific error messages
        let errorMessage = err.message || 'Failed to initialize video call';
        
        if (err.message && err.message.includes('members')) {
          errorMessage = 'Stream error code 4: JoinCall failed with error: "' + err.message + '"';
        } else if (err.code === 'ERR_NETWORK') {
          errorMessage = 'Network error: Unable to connect to Stream servers. Check your internet connection.';
        } else if (err.message && err.message.includes('token')) {
          errorMessage = 'Invalid Stream token. Please check your Stream API configuration.';
        }
        
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    if (user && callId) {
      initializeCall();
    }

    // Cleanup
    return () => {
      if (call) {
        call.leave().catch(err => console.error('Error leaving call:', err));
      }
      if (client) {
        client.disconnectUser().catch(err => console.error('Error disconnecting user:', err));
      }
    };
  }, [sessionId, callId, user]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="relative mb-5">
            <div className="w-16 h-16 border-4 border-blue-500/20 rounded-full mx-auto"></div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-t-blue-500 rounded-full animate-spin mx-auto"></div>
          </div>
          <p className="text-slate-400 font-semibold">Connecting to video call...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950 p-6">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 bg-yellow-500/10 rounded-2xl border border-yellow-500/20 flex items-center justify-center mb-5 mx-auto">
            <VideoOff className="h-10 w-10 text-yellow-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Video Setup Required</h3>
          <p className="text-sm text-slate-400 mb-5">{error}</p>
          <div className="text-xs text-slate-500 bg-slate-900 p-4 rounded-xl border border-slate-800 text-left">
            <p className="font-bold mb-3 text-slate-300">Quick Setup:</p>
            <ol className="space-y-2 list-decimal list-inside leading-relaxed">
              <li>Get free API key from <a href="https://getstream.io" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline font-semibold">getstream.io</a></li>
              <li>Add to <code className="px-1.5 py-0.5 bg-slate-800 rounded text-blue-400">frontend/.env</code>:<br/>
                <code className="text-xs mt-1 block bg-slate-800 p-2 rounded">VITE_STREAM_API_KEY=your_key</code>
              </li>
              <li>Add to <code className="px-1.5 py-0.5 bg-slate-800 rounded text-blue-400">backend/.env</code>:<br/>
                <code className="text-xs mt-1 block bg-slate-800 p-2 rounded">STREAM_API_KEY=your_key<br/>STREAM_API_SECRET=your_secret</code>
              </li>
              <li>Restart both servers</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  if (!client || !call) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950">
        <p className="text-slate-500 font-semibold">Initializing...</p>
      </div>
    );
  }

  return (
    <StreamVideo client={client}>
      <StreamCall call={call}>
        <VideoCallUI onLeave={onLeave} />
      </StreamCall>
    </StreamVideo>
  );
};

export default VideoCall;

