import { useEffect, useState } from 'react';
import { StreamChat } from 'stream-chat';
import {
  Chat,
  Channel,
  Window,
  MessageList,
  MessageInput,
  Thread,
} from 'stream-chat-react';
import 'stream-chat-react/dist/css/v2/index.css';
import { chatAPI } from '../config/api';
import { Loader2, AlertCircle } from 'lucide-react';

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const ChatPanel = ({ sessionId, callId, user }) => {
  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const initializeChat = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check if Stream is configured
        if (!STREAM_API_KEY || STREAM_API_KEY === 'your_stream_api_key_here') {
          throw new Error('Stream Chat not configured');
        }

        // Get Stream token from backend
        const tokenResponse = await chatAPI.getStreamToken();
        const { token, userId, userName, userImage } = tokenResponse.data;

        // Check if we got a mock token
        if (token === 'mock_token') {
          throw new Error('Stream API keys not configured on server');
        }

        // Initialize Stream Chat client
        const client = StreamChat.getInstance(STREAM_API_KEY);
        
        await client.connectUser(
          {
            id: userId,
            name: userName || 'User',
            image: userImage || `https://ui-avatars.com/api/?name=${userName || 'User'}`,
          },
          token
        );

        setChatClient(client);

        // Get or create channel for this session
        const chatChannel = client.channel('messaging', callId, {
          name: `Session Chat`,
          members: [userId],
        });

        await chatChannel.watch();
        setChannel(chatChannel);
      } catch (err) {
        console.error('Error initializing chat:', err);
        setError(err.message || 'Failed to initialize chat');
      } finally {
        setLoading(false);
      }
    };

    if (user && callId) {
      initializeChat();
    }

    // Cleanup
    return () => {
      if (chatClient) {
        chatClient.disconnectUser().catch(console.error);
      }
    };
  }, [sessionId, callId, user]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="relative mb-5">
            <div className="w-14 h-14 border-4 border-blue-500/20 rounded-full mx-auto"></div>
            <div className="absolute inset-0 w-14 h-14 border-4 border-transparent border-t-blue-500 rounded-full animate-spin mx-auto"></div>
          </div>
          <p className="text-slate-400 text-sm font-semibold">Connecting to chat...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950 p-5">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 bg-yellow-500/10 rounded-2xl border border-yellow-500/20 flex items-center justify-center mb-4 mx-auto">
            <AlertCircle className="h-8 w-8 text-yellow-400" />
          </div>
          <h3 className="text-base font-bold text-white mb-2">Chat Setup Required</h3>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">{error}</p>
          <details className="text-xs text-slate-500 bg-slate-900 p-4 rounded-xl border border-slate-800 text-left">
            <summary className="font-bold cursor-pointer mb-3 text-slate-300">Setup Steps</summary>
            <ol className="space-y-1.5 list-decimal list-inside text-xs leading-relaxed">
              <li>Get API keys from <span className="text-blue-400 font-semibold">getstream.io</span></li>
              <li>Configure environment variables</li>
              <li>Restart both servers</li>
            </ol>
          </details>
        </div>
      </div>
    );
  }

  if (!chatClient || !channel) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-950">
        <p className="text-slate-500 text-sm font-semibold">Initializing chat...</p>
      </div>
    );
  }

  return (
    <div className="h-full stream-chat-custom">
      <Chat client={chatClient} theme="messaging dark">
        <Channel channel={channel}>
          <Window>
            <MessageList />
            <MessageInput />
          </Window>
          <Thread />
        </Channel>
      </Chat>
    </div>
  );
};

export default ChatPanel;
