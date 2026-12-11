/**
 * Create Mock Session for Testing
 * This script helps create mock sessions for UI testing without database
 */

import { mockSessionHelpers, getMockUsers } from '../middleware/mockDatabase.js';

// Mock user IDs (these will be created when users authenticate via Clerk)
const MOCK_HOST_ID = 'user_test_host_123';
const MOCK_PARTICIPANT_ID = 'user_test_participant_456';

export function createTestSessions() {
  console.log('\n📝 Creating mock test sessions...\n');

  // Create a mock session for testing
  const testSession1 = mockSessionHelpers.createSession({
    problem: 'Two Sum',
    difficulty: 'easy',
    host: MOCK_HOST_ID,
    callId: `test_call_${Date.now()}`,
    status: 'active',
    participant: null,
  });

  console.log('✅ Created test session 1:', {
    id: testSession1._id,
    problem: testSession1.problem,
    difficulty: testSession1.difficulty,
    status: testSession1.status,
  });

  // Create another session with participant
  const testSession2 = mockSessionHelpers.createSession({
    problem: 'Reverse Linked List',
    difficulty: 'medium',
    host: MOCK_HOST_ID,
    callId: `test_call_${Date.now() + 1}`,
    status: 'active',
    participant: MOCK_PARTICIPANT_ID,
  });

  console.log('✅ Created test session 2:', {
    id: testSession2._id,
    problem: testSession2.problem,
    difficulty: testSession2.difficulty,
    status: testSession2.status,
  });

  // Create a completed session
  const testSession3 = mockSessionHelpers.createSession({
    problem: 'Valid Parentheses',
    difficulty: 'easy',
    host: MOCK_HOST_ID,
    callId: `test_call_${Date.now() + 2}`,
    status: 'completed',
    participant: MOCK_PARTICIPANT_ID,
  });

  console.log('✅ Created test session 3:', {
    id: testSession3._id,
    problem: testSession3.problem,
    difficulty: testSession3.difficulty,
    status: testSession3.status,
  });

  console.log('\n✨ Mock sessions created successfully!\n');
  console.log('📋 To test the UI:');
  console.log('   1. Login to the application');
  console.log('   2. Go to Dashboard');
  console.log('   3. Create a new session');
  console.log('   4. Navigate to the session room');
  console.log('   5. Test the "Copy Link" and "End Session" buttons\n');

  return {
    session1: testSession1,
    session2: testSession2,
    session3: testSession3,
  };
}

// Log existing mock data
export function logMockData() {
  const users = getMockUsers();
  const sessions = mockSessionHelpers.getSessions();

  console.log('\n📊 Current Mock Data:\n');
  console.log(`Users: ${users.size}`);
  users.forEach((user, clerkId) => {
    console.log(`  - ${user.name} (${clerkId})`);
  });

  console.log(`\nSessions: ${sessions.length}`);
  sessions.forEach((session) => {
    console.log(`  - ${session.problem} [${session.difficulty}] - ${session.status}`);
  });
  console.log('');
}
