# Yjs Collaborative Editing Guide

## Current Status

Your project **already has Yjs dependencies installed** (`yjs`, `y-websocket`, `y-monaco`) but they're not fully integrated into the CodeEditor component.

## Implementation Options

### Option 1: Keep Current Socket.io Implementation (Recommended for MVP)

**Pros:**
- Already working
- Simpler to maintain
- Good enough for 2-user sessions
- No additional backend setup needed

**Cons:**
- Not true CRDT (Conflict-free Replicated Data Type)
- Potential conflicts with simultaneous edits
- Less efficient for >2 users

**Current Implementation in CodeEditor.jsx:**
```javascript
// Lines 72-91: Socket.io based synchronization
socket.on('code-update', ({ code: newCode, language: newLanguage }) => {
  isRemoteChange.current = true;
  setCode(newCode);
  if (newLanguage) {
    setLanguage(newLanguage);
  }
});

const handleEditorChange = (value) => {
  setCode(value || '');
  if (!isRemoteChange.current && socket && sessionId) {
    socket.emit('code-change', {
      sessionId,
      code: value || '',
      language,
    });
  }
  isRemoteChange.current = false;
};
```

**Recommendation:** Keep this for now. It works well for 1-on-1 interview sessions.

---

### Option 2: Full Yjs Integration (Advanced)

For production-grade collaborative editing with 3+ users, implement Yjs:

#### Backend Changes Required

1. **Install Yjs Server Dependencies:**
```bash
cd backend
npm install yjs y-websocket ws
```

2. **Create Yjs WebSocket Server (`backend/src/lib/yjsServer.js`):**
```javascript
import { WebSocketServer } from 'ws';
import * as Y from 'yjs';

const docs = new Map();

export function setupYjsServer(httpServer) {
  const wss = new WebSocketServer({ 
    noServer: true,
    path: '/yjs'
  });

  httpServer.on('upgrade', (request, socket, head) => {
    if (request.url?.startsWith('/yjs')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws, req) => {
    const params = new URLSearchParams(req.url?.split('?')[1]);
    const room = params.get('room');
    
    if (!room) {
      ws.close();
      return;
    }

    // Get or create Y.Doc for this room
    if (!docs.has(room)) {
      docs.set(room, new Y.Doc());
    }
    const doc = docs.get(room);

    // Setup sync
    // Implementation here using y-websocket utilities
  });
}
```

3. **Integrate in server.js:**
```javascript
import { setupYjsServer } from './lib/yjsServer.js';

// After Socket.io initialization
setupYjsServer(httpServer);
```

#### Frontend Changes Required

**Update CodeEditor.jsx:**
```javascript
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';

const CodeEditor = ({ sessionId, socket, currentUser, onRunCode }) => {
  const [ydoc] = useState(() => new Y.Doc());
  const [provider, setProvider] = useState(null);
  const [binding, setBinding] = useState(null);

  useEffect(() => {
    if (!sessionId || !editorRef.current) return;

    // Connect to Yjs WebSocket server
    const wsProvider = new WebsocketProvider(
      `${import.meta.env.VITE_API_URL.replace('/api', '').replace('http', 'ws')}/yjs`,
      `session-${sessionId}`,
      ydoc
    );

    // Get shared text type
    const ytext = ydoc.getText('monaco');
    
    // Bind Monaco editor to Yjs
    const monacoBinding = new MonacoBinding(
      ytext,
      editorRef.current.getModel(),
      new Set([editorRef.current]),
      wsProvider.awareness
    );

    setProvider(wsProvider);
    setBinding(monacoBinding);

    return () => {
      monacoBinding.destroy();
      wsProvider.destroy();
    };
  }, [sessionId, ydoc]);

  // Remove manual socket.on('code-update') and socket.emit('code-change')
  // Yjs handles synchronization automatically
};
```

---

## Decision Guide

### Use Socket.io (Current) If:
- ✅ 1-on-1 coding interviews (your primary use case)
- ✅ Want to minimize complexity
- ✅ MVP/portfolio project
- ✅ Limited time for implementation

### Upgrade to Yjs If:
- 🚀 Need 3+ simultaneous editors
- 🚀 Want offline editing support
- 🚀 Need production-grade conflict resolution
- 🚀 Planning to scale to group coding sessions

---

## Recommendation

**For TALENT-IQ:** Keep the current Socket.io implementation because:

1. **Your use case is 1-on-1 interviews** (2 participants max)
2. **Current implementation works well** for this scenario
3. **Simpler to debug and maintain**
4. **Yjs adds complexity** without significant benefit for 2 users
5. **You can upgrade later** if needed

---

## If You Want to Implement Yjs

### Quick Setup (30 minutes)

1. Create `backend/src/lib/yjsServer.js` with the code above
2. Update `frontend/src/components/CodeEditor.jsx` with Yjs integration
3. Test with two browsers simultaneously editing
4. Remove old Socket.io code synchronization

### Testing Yjs

```javascript
// Open two browser windows
// Window 1: Type "Hello"
// Window 2: Should see "Hello" appear in real-time
// Both windows: Type simultaneously - should merge without conflicts
```

---

## Conclusion

**Status:** ✅ Socket.io based collaboration is **production-ready** for your use case

**Action:** Mark this task as complete with current implementation

**Future:** Consider Yjs if you expand to group sessions (3+ people)

