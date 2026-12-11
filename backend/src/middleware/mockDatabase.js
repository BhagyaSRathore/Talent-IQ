/**
 * Mock Database Middleware for Development
 * 
 * This middleware allows the app to run without a MongoDB connection
 * for testing and development purposes.
 */

import mongoose from "mongoose";

// In-memory user store for development
const mockUsers = new Map();
const mockSessions = new Map();

// Mock problems data
const mockProblems = [
  {
    _id: "mock_problem_1",
    title: "Two Sum",
    slug: "two-sum",
    difficulty: "easy",
    category: "arrays",
    description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
    examples: [
      { input: "nums = [2,7,11,15], target = 9", output: "[0,1]", explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]." }
    ],
    constraints: ["2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9", "Only one valid answer exists"],
    tags: ["array", "hash-table"],
    isActive: true,
    createdAt: new Date("2024-01-01"),
  },
  {
    _id: "mock_problem_2",
    title: "Reverse Linked List",
    slug: "reverse-linked-list",
    difficulty: "easy",
    category: "linked-lists",
    description: "Given the head of a singly linked list, reverse the list, and return the reversed list.",
    examples: [
      { input: "head = [1,2,3,4,5]", output: "[5,4,3,2,1]" }
    ],
    constraints: ["The number of nodes in the list is the range [0, 5000]"],
    tags: ["linked-list", "recursion"],
    isActive: true,
    createdAt: new Date("2024-01-02"),
  },
  {
    _id: "mock_problem_3",
    title: "Valid Parentheses",
    slug: "valid-parentheses",
    difficulty: "easy",
    category: "stacks",
    description: "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.",
    examples: [
      { input: "s = '()'", output: "true" },
      { input: "s = '()[]{}'", output: "true" },
      { input: "s = '(]'", output: "false" }
    ],
    constraints: ["1 <= s.length <= 10^4"],
    tags: ["stack", "string"],
    isActive: true,
    createdAt: new Date("2024-01-03"),
  },
  {
    _id: "mock_problem_4",
    title: "Merge Two Sorted Lists",
    slug: "merge-two-sorted-lists",
    difficulty: "easy",
    category: "linked-lists",
    description: "Merge two sorted linked lists and return it as a sorted list.",
    examples: [
      { input: "list1 = [1,2,4], list2 = [1,3,4]", output: "[1,1,2,3,4,4]" }
    ],
    constraints: ["The number of nodes in both lists is in the range [0, 50]"],
    tags: ["linked-list", "recursion"],
    isActive: true,
    createdAt: new Date("2024-01-04"),
  },
  {
    _id: "mock_problem_5",
    title: "Binary Search",
    slug: "binary-search",
    difficulty: "easy",
    category: "searching",
    description: "Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums.",
    examples: [
      { input: "nums = [-1,0,3,5,9,12], target = 9", output: "4" }
    ],
    constraints: ["1 <= nums.length <= 10^4", "All integers in nums are unique"],
    tags: ["array", "binary-search"],
    isActive: true,
    createdAt: new Date("2024-01-05"),
  },
  {
    _id: "mock_problem_6",
    title: "Longest Substring Without Repeating Characters",
    slug: "longest-substring-without-repeating",
    difficulty: "medium",
    category: "strings",
    description: "Given a string s, find the length of the longest substring without repeating characters.",
    examples: [
      { input: "s = 'abcabcbb'", output: "3", explanation: "The answer is 'abc', with the length of 3." }
    ],
    constraints: ["0 <= s.length <= 5 * 10^4"],
    tags: ["hash-table", "string", "sliding-window"],
    isActive: true,
    createdAt: new Date("2024-01-06"),
  },
  {
    _id: "mock_problem_7",
    title: "Add Two Numbers",
    slug: "add-two-numbers",
    difficulty: "medium",
    category: "linked-lists",
    description: "You are given two non-empty linked lists representing two non-negative integers. Add the two numbers and return the sum as a linked list.",
    examples: [
      { input: "l1 = [2,4,3], l2 = [5,6,4]", output: "[7,0,8]", explanation: "342 + 465 = 807" }
    ],
    constraints: ["The number of nodes in each linked list is in the range [1, 100]"],
    tags: ["linked-list", "math", "recursion"],
    isActive: true,
    createdAt: new Date("2024-01-07"),
  },
  {
    _id: "mock_problem_8",
    title: "3Sum",
    slug: "3sum",
    difficulty: "medium",
    category: "arrays",
    description: "Given an integer array nums, return all the triplets [nums[i], nums[j], nums[k]] such that i != j, i != k, and j != k, and nums[i] + nums[j] + nums[k] == 0.",
    examples: [
      { input: "nums = [-1,0,1,2,-1,-4]", output: "[[-1,-1,2],[-1,0,1]]" }
    ],
    constraints: ["3 <= nums.length <= 3000"],
    tags: ["array", "two-pointers", "sorting"],
    isActive: true,
    createdAt: new Date("2024-01-08"),
  },
  {
    _id: "mock_problem_9",
    title: "LRU Cache",
    slug: "lru-cache",
    difficulty: "medium",
    category: "hash-tables",
    description: "Design a data structure that follows the constraints of a Least Recently Used (LRU) cache.",
    examples: [
      { input: "['LRUCache', 'put', 'put', 'get', 'put', 'get']", output: "[null, null, null, 1, null, -1]" }
    ],
    constraints: ["1 <= capacity <= 3000", "0 <= key <= 10^4"],
    tags: ["hash-table", "linked-list", "design"],
    isActive: true,
    createdAt: new Date("2024-01-09"),
  },
  {
    _id: "mock_problem_10",
    title: "Median of Two Sorted Arrays",
    slug: "median-of-two-sorted-arrays",
    difficulty: "hard",
    category: "arrays",
    description: "Given two sorted arrays nums1 and nums2 of size m and n respectively, return the median of the two sorted arrays.",
    examples: [
      { input: "nums1 = [1,3], nums2 = [2]", output: "2.00000" }
    ],
    constraints: ["nums1.length == m", "nums2.length == n", "0 <= m <= 1000"],
    tags: ["array", "binary-search", "divide-and-conquer"],
    isActive: true,
    createdAt: new Date("2024-01-10"),
  },
];

export const checkDatabaseConnection = (req, res, next) => {
  // If database is connected, continue normally
  if (mongoose.connection.readyState === 1) {
    return next();
  }

  // If database is not connected, inject mock functionality
  req.useMockDatabase = true;
  next();
};

/**
 * Create a mock database middleware for protectRoute
 * This allows authentication to work without database
 */
export const mockProtectRoute = [
  async (req, res, next) => {
    try {
      // Check if we should use mock database
      if (mongoose.connection.readyState !== 1) {
        const clerkId = req.auth?.userId;

        if (!clerkId) {
          return res.status(401).json({ message: "Unauthorized - invalid token" });
        }

        // Create or get mock user
        let user = mockUsers.get(clerkId);
        
        if (!user) {
          const clerkUser = req.auth();
          user = {
            _id: `mock_${clerkId}`,
            clerkId: clerkId,
            email: clerkUser?.sessionClaims?.email || `user_${clerkId}@temp.com`,
            name: clerkUser?.sessionClaims?.name || clerkUser?.sessionClaims?.firstName || "User",
            profileImage: clerkUser?.sessionClaims?.imageUrl || "",
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          mockUsers.set(clerkId, user);
          console.log("✅ Mock user created for development:", clerkId);
        }

        req.user = user;
        req.useMockDatabase = true;
        return next();
      }

      next();
    } catch (error) {
      console.error("Error in mockProtectRoute:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  },
];

/**
 * Mock Session helpers
 */
export const mockSessionHelpers = {
  // Helper to populate session with user data (mimics MongoDB populate)
  populateSession(session) {
    if (!session) return null;
    
    const populatedSession = { ...session };
    
    // Populate host
    if (session.host) {
      // Extract clerkId from mock user ID (format: mock_user_xxx or just the clerkId)
      let clerkId = session.host;
      if (typeof session.host === 'string' && session.host.startsWith('mock_')) {
        clerkId = session.host.replace('mock_', '');
      }
      
      const hostUser = mockUsers.get(clerkId);
      if (hostUser) {
        populatedSession.host = {
          _id: hostUser._id,
          name: hostUser.name,
          email: hostUser.email,
          profileImage: hostUser.profileImage,
          clerkId: hostUser.clerkId,
        };
      }
    }
    
    // Populate participant
    if (session.participant) {
      // Extract clerkId from mock user ID
      let clerkId = session.participant;
      if (typeof session.participant === 'string' && session.participant.startsWith('mock_')) {
        clerkId = session.participant.replace('mock_', '');
      }
      
      const participantUser = mockUsers.get(clerkId);
      if (participantUser) {
        populatedSession.participant = {
          _id: participantUser._id,
          name: participantUser.name,
          email: participantUser.email,
          profileImage: participantUser.profileImage,
          clerkId: participantUser.clerkId,
        };
      }
    }
    
    return populatedSession;
  },

  createSession(data) {
    const sessionId = `mock_session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const session = {
      _id: sessionId,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockSessions.set(sessionId, session);
    return session;
  },

  getSession(id) {
    const session = mockSessions.get(id);
    if (!session) return null;
    
    // Populate host and participant with user data
    return mockSessionHelpers.populateSession(session);
  },

  getSessions(filter = {}) {
    const allSessions = Array.from(mockSessions.values());
    
    // Apply filters
    let filtered = allSessions;
    
    if (filter.status) {
      filtered = filtered.filter(s => s.status === filter.status);
    }
    
    if (filter.host) {
      filtered = filtered.filter(s => s.host === filter.host);
    }

    if (filter.participant) {
      filtered = filtered.filter(s => s.participant === filter.participant);
    }
    
    // Sort by createdAt descending (most recent first)
    const sorted = filtered.sort((a, b) => b.createdAt - a.createdAt);
    
    // Populate host and participant with user data
    return sorted.map(session => mockSessionHelpers.populateSession(session));
  },

  deleteSession(id) {
    return mockSessions.delete(id);
  },

  updateSession(id, updates) {
    const session = mockSessions.get(id);
    if (session) {
      Object.assign(session, updates, { updatedAt: new Date() });
      mockSessions.set(id, session);
    }
    return session;
  },

  // Helper to get user by mock ID
  getUserById(mockUserId) {
    const clerkId = mockUserId.replace('mock_', '');
    return mockUsers.get(clerkId);
  },

  // Get all users (for debugging)
  getAllUsers() {
    return Array.from(mockUsers.values());
  },
};

/**
 * Check if using mock database
 */
export const isUsingMockDatabase = () => {
  return mongoose.connection.readyState !== 1;
};

/**
 * Get mock users (for population purposes)
 */
export const getMockUsers = () => mockUsers;

/**
 * Get mock sessions (for debugging)
 */
export const getMockSessions = () => mockSessions;

/**
 * Mock Problem helpers
 */
export const mockProblemHelpers = {
  getProblems: (filter = {}, options = {}) => {
    let problems = [...mockProblems];
    
    // Apply filters
    if (filter.difficulty) {
      problems = problems.filter(p => p.difficulty === filter.difficulty);
    }
    
    if (filter.category) {
      problems = problems.filter(p => p.category === filter.category);
    }
    
    if (filter.search) {
      const searchLower = filter.search.toLowerCase();
      problems = problems.filter(p => 
        p.title.toLowerCase().includes(searchLower) ||
        p.description.toLowerCase().includes(searchLower) ||
        p.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );
    }

    // Sort
    const sortBy = options.sortBy || 'createdAt';
    const sortOrder = options.sortOrder || 'desc';
    problems.sort((a, b) => {
      const aVal = a[sortBy];
      const bVal = b[sortBy];
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });

    // Pagination
    const page = options.page || 1;
    const limit = options.limit || 20;
    const skip = (page - 1) * limit;
    const paginatedProblems = problems.slice(skip, skip + limit);

    return {
      problems: paginatedProblems,
      total: problems.length,
    };
  },

  getProblemBySlug: (slug) => {
    return mockProblems.find(p => p.slug === slug && p.isActive);
  },

  getProblemById: (id) => {
    return mockProblems.find(p => p._id === id && p.isActive);
  },

  getCategories: () => {
    const categories = [
      { value: 'arrays', label: 'Arrays', icon: '📊' },
      { value: 'strings', label: 'Strings', icon: '📝' },
      { value: 'linked-lists', label: 'Linked Lists', icon: '🔗' },
      { value: 'stacks', label: 'Stacks', icon: '📚' },
      { value: 'queues', label: 'Queues', icon: '🎫' },
      { value: 'trees', label: 'Trees', icon: '🌳' },
      { value: 'graphs', label: 'Graphs', icon: '🕸️' },
      { value: 'sorting', label: 'Sorting', icon: '🔄' },
      { value: 'searching', label: 'Searching', icon: '🔍' },
      { value: 'dynamic-programming', label: 'Dynamic Programming', icon: '🧩' },
      { value: 'recursion', label: 'Recursion', icon: '♻️' },
      { value: 'backtracking', label: 'Backtracking', icon: '↩️' },
      { value: 'greedy', label: 'Greedy', icon: '🎯' },
      { value: 'math', label: 'Math', icon: '➗' },
      { value: 'bit-manipulation', label: 'Bit Manipulation', icon: '💾' },
      { value: 'hash-tables', label: 'Hash Tables', icon: '#️⃣' },
      { value: 'heaps', label: 'Heaps', icon: '⛰️' },
      { value: 'two-pointers', label: 'Two Pointers', icon: '👉👉' },
      { value: 'sliding-window', label: 'Sliding Window', icon: '🪟' },
      { value: 'system-design', label: 'System Design', icon: '🏗️' },
    ];

    // Count problems per category
    const counts = {};
    mockProblems.forEach(p => {
      if (p.isActive) {
        counts[p.category] = (counts[p.category] || 0) + 1;
      }
    });

    return categories.map(cat => ({
      ...cat,
      count: counts[cat.value] || 0,
    }));
  },

  getRandomProblem: (filter = {}) => {
    let problems = mockProblems.filter(p => p.isActive);
    
    if (filter.difficulty) {
      problems = problems.filter(p => p.difficulty === filter.difficulty);
    }
    
    if (filter.category) {
      problems = problems.filter(p => p.category === filter.category);
    }

    if (problems.length === 0) return null;

    const randomIndex = Math.floor(Math.random() * problems.length);
    return problems[randomIndex];
  },
};
