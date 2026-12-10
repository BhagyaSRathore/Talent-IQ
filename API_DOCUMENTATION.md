# TALENT-IQ API Documentation

## Overview

Base URL: `http://localhost:5000/api` (development)  
Production: `https://your-backend.onrender.com/api`

## Authentication

All protected endpoints require a Bearer token from Clerk:

```
Authorization: Bearer <clerk_jwt_token>
```

---

## Endpoints

### Health Check

#### GET /health
Check server status and feature availability

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-10-14T10:00:00.000Z",
  "uptime": 1234.56,
  "environment": "development",
  "features": {
    "authentication": true,
    "videoChat": true,
    "codeExecution": true,
    "errorTracking": false,
    "backgroundJobs": false
  },
  "version": "1.0.0"
}
```

---

### Sessions

#### POST /sessions
Create a new coding session

**Auth:** Required  
**Body:**
```json
{
  "problemId": "507f1f77bcf86cd799439011",
  "problem": "Two Sum",
  "difficulty": "easy",
  "language": "javascript"
}
```

**Response:** `201 Created`
```json
{
  "session": {
    "_id": "session_id",
    "host": "user_id",
    "problem": "Two Sum",
    "difficulty": "easy",
    "language": "javascript",
    "status": "active",
    "createdAt": "2024-10-14T10:00:00.000Z"
  }
}
```

#### GET /sessions/active
Get all active sessions

**Auth:** Required  
**Response:** `200 OK`
```json
{
  "sessions": [
    {
      "_id": "session_id",
      "host": { "name": "John Doe" },
      "problem": "Two Sum",
      "difficulty": "easy",
      "status": "active",
      "participant": null
    }
  ]
}
```

#### GET /sessions/my-recent
Get user's recent sessions

**Auth:** Required  
**Response:** `200 OK`

#### GET /sessions/:id
Get session by ID

**Auth:** Required

#### POST /sessions/:id/join
Join an existing session

**Auth:** Required

#### POST /sessions/:id/end
End a session

**Auth:** Required

---

### Problems

#### GET /problems
Get list of problems with filtering

**Auth:** Required  
**Query Parameters:**
- `difficulty` (optional): easy | medium | hard
- `category` (optional): arrays, strings, etc.
- `search` (optional): Search term
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:** `200 OK`
```json
{
  "problems": [
    {
      "_id": "problem_id",
      "title": "Two Sum",
      "slug": "two-sum",
      "description": "...",
      "difficulty": "easy",
      "category": "arrays",
      "tags": ["array", "hash-table"],
      "companies": ["Google", "Amazon"]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

#### GET /problems/:slug
Get problem by slug

**Auth:** Required

#### GET /problems/:id
Get problem by ID

**Auth:** Required

#### GET /problems/categories
Get all problem categories

**Response:**
```json
{
  "categories": [
    {
      "value": "arrays",
      "label": "Arrays",
      "icon": "📊",
      "count": 25
    }
  ]
}
```

#### GET /problems/random
Get random problem

**Query Parameters:**
- `difficulty` (optional)
- `category` (optional)

---

### Code Execution

#### POST /execute/run
Run code without saving

**Auth:** Required  
**Body:**
```json
{
  "code": "console.log('Hello World');",
  "language": "javascript",
  "stdin": ""
}
```

**Response:** `200 OK`
```json
{
  "output": {
    "stdout": "Hello World\n",
    "stderr": "",
    "compile_output": "",
    "time": "0.05",
    "memory": 2048,
    "status": { "id": 3, "description": "Accepted" },
    "exit_code": 0
  },
  "warnings": [],
  "isMock": false
}
```

#### POST /execute/submit
Submit code (save to database)

**Auth:** Required  
**Body:**
```json
{
  "sessionId": "session_id",
  "code": "console.log('Hello');",
  "language": "javascript",
  "stdin": ""
}
```

**Response:** `201 Created`

#### GET /execute/submissions/:sessionId
Get submissions for a session

**Auth:** Required

#### GET /execute/my-submissions
Get user's submissions

**Auth:** Required  
**Query:** `limit` (default: 20)

---

### Chat & Video

#### GET /chat/token
Get Stream authentication token

**Auth:** Required  
**Response:**
```json
{
  "token": "eyJhbGc...",
  "userId": "user_id",
  "userName": "John Doe",
  "userImage": "https://..."
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "message": "Validation error",
  "errors": ["Field is required"]
}
```

### 401 Unauthorized
```json
{
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "message": "You are not a participant in this session"
}
```

### 404 Not Found
```json
{
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Internal Server Error",
  "eventId": "sentry_event_id"
}
```

---

## Rate Limiting

- General: 100 requests per 15 minutes per IP
- Code execution: 50 requests per 15 minutes per IP
- Submissions: 30 requests per 15 minutes per IP

---

## WebSocket Events (Socket.io)

### Client → Server

- `join-session`: Join a session room
- `leave-session`: Leave a session room
- `code-change`: Broadcast code changes
- `language-change`: Broadcast language change
- `code-execution`: Notify execution started

### Server → Client

- `current-participants`: Current participants list
- `user-joined`: User joined notification
- `user-left`: User left notification
- `code-update`: Code update from other user
- `language-update`: Language change from other user

---

## Interactive Documentation

For interactive API documentation with try-it-out functionality:

1. Install Swagger: `npm install swagger-jsdoc swagger-ui-express`
2. Start server
3. Visit: `http://localhost:5000/api-docs`

---

## Code Examples

### JavaScript/Node.js
```javascript
const response = await fetch('http://localhost:5000/api/problems', {
  headers: {
    'Authorization': `Bearer ${clerkToken}`,
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
```

### cURL
```bash
curl -X GET http://localhost:5000/api/problems \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Postman Collection

Import the API into Postman:
1. Create new collection
2. Set base URL variable: `{{base_url}}`
3. Add Clerk token to Authorization header
4. Import endpoints from this documentation

