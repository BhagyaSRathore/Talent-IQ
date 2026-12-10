# Testing Guide for TALENT-IQ

## Overview

This project includes testing infrastructure for both backend (Jest) and frontend (Vitest) with sample tests.

---

## Backend Testing (Jest)

### Installation

```bash
cd backend
npm install --save-dev jest supertest @types/jest
```

### Running Tests

```bash
# Run all tests
npm test

# Run in watch mode (re-runs on file changes)
npm run test:watch

# Run with coverage report
npm run test:coverage
```

### Test Structure

```
backend/
├── jest.config.js           # Jest configuration
├── jest.setup.js            # Test setup (env variables, mocks)
└── src/
    └── __tests__/          # Test files
        ├── judge0.test.js
        └── health.test.js
```

### Writing Tests

Create test files in `src/__tests__/` or name them `*.test.js`:

```javascript
import { validateCode } from '../lib/judge0.js';

describe('Judge0 Validation', () => {
  it('validates JavaScript code', () => {
    const result = validateCode('console.log("test")', 'javascript');
    expect(result.isValid).toBe(true);
  });
});
```

### API Testing with Supertest

```javascript
import request from 'supertest';
import { app } from '../server.js';

describe('GET /health', () => {
  it('should return 200', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
  });
});
```

---

## Frontend Testing (Vitest + React Testing Library)

### Installation

```bash
cd frontend
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

### Running Tests

```bash
# Run all tests
npm test

# Run with UI (browser interface)
npm run test:ui

# Run with coverage
npm run test:coverage
```

### Test Structure

```
frontend/
├── vitest.config.js              # Vitest configuration
├── src/
    ├── test/
    │   └── setup.js              # Test setup
    └── components/
        └── __tests__/            # Component tests
            └── LoadingSpinner.test.jsx
```

### Writing Component Tests

```javascript
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import LoadingSpinner from '../LoadingSpinner';

describe('LoadingSpinner', () => {
  it('renders with text', () => {
    render(<LoadingSpinner text="Loading..." />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });
});
```

### Testing User Interactions

```javascript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import ThemeToggle from '../ThemeToggle';

describe('ThemeToggle', () => {
  it('calls toggleTheme on click', async () => {
    const user = userEvent.setup();
    const mockToggle = vi.fn();
    
    render(<ThemeToggle toggleTheme={mockToggle} />);
    
    await user.click(screen.getByRole('button'));
    expect(mockToggle).toHaveBeenCalledOnce();
  });
});
```

---

## Coverage Goals

### Current Status
- Backend: ~20% coverage (basic tests only)
- Frontend: ~10% coverage (sample tests)

### Recommended Targets
- **Critical paths:** 80%+ (authentication, session management, code execution)
- **Business logic:** 70%+ (problem management, submission handling)
- **UI components:** 50%+ (reusable components)
- **Overall:** 60%+

---

## What to Test

### Backend Priority

#### High Priority (Must Test)
- ✅ Code execution validation (judge0.test.js)
- ⬜ Session CRUD operations
- ⬜ Authentication middleware
- ⬜ Problem API endpoints
- ⬜ Submission handling

#### Medium Priority
- ⬜ Error handling
- ⬜ Input validation
- ⬜ Database models
- ⬜ Socket.io events

#### Low Priority
- ⬜ Utility functions
- ⬜ Configuration loading
- ⬜ Logging

### Frontend Priority

#### High Priority (Must Test)
- ✅ LoadingSpinner component
- ⬜ Error handling components
- ⬜ Session creation flow
- ⬜ Problem filtering
- ⬜ Code editor integration

#### Medium Priority
- ⬜ Theme switching
- ⬜ Navigation
- ⬜ Forms and validation
- ⬜ API error handling

#### Low Priority
- ⬜ Static pages
- ⬜ Styling and layout
- ⬜ Icons and graphics

---

## Testing Best Practices

### 1. Test Naming Convention
```javascript
describe('ComponentName or FunctionName', () => {
  it('should do something specific', () => {
    // Test code
  });
});
```

### 2. AAA Pattern (Arrange, Act, Assert)
```javascript
it('should validate code', () => {
  // Arrange
  const code = 'console.log("test")';
  const language = 'javascript';
  
  // Act
  const result = validateCode(code, language);
  
  // Assert
  expect(result.isValid).toBe(true);
});
```

### 3. Mock External Dependencies
```javascript
import { vi } from 'vitest';

// Mock API calls
vi.mock('../config/api', () => ({
  problemAPI: {
    getProblems: vi.fn(() => Promise.resolve({ data: { problems: [] } }))
  }
}));
```

### 4. Test Edge Cases
```javascript
describe('validateCode', () => {
  it('handles empty code', () => { /* ... */ });
  it('handles very long code', () => { /* ... */ });
  it('handles special characters', () => { /* ... */ });
  it('handles null/undefined', () => { /* ... */ });
});
```

### 5. Use Data-Driven Tests
```javascript
describe.each([
  ['javascript', 63],
  ['python', 71],
  ['java', 62],
])('Language %s', (language, expectedId) => {
  it(`should map to ID ${expectedId}`, () => {
    expect(LANGUAGE_IDS[language]).toBe(expectedId);
  });
});
```

---

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd backend && npm install
      - run: cd backend && npm test

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm install
      - run: cd frontend && npm test
```

---

## Troubleshooting

### Backend Issues

**Problem:** `SyntaxError: Cannot use import statement outside a module`
```bash
# Solution: Add NODE_OPTIONS flag
NODE_OPTIONS=--experimental-vm-modules npm test
```

**Problem:** Database connection in tests
```bash
# Use in-memory MongoDB or mock
npm install --save-dev mongodb-memory-server
```

### Frontend Issues

**Problem:** `ReferenceError: window is not defined`
```javascript
// Solution: Use jsdom environment
// In vitest.config.js:
export default {
  test: { environment: 'jsdom' }
}
```

**Problem:** `Cannot find module '@testing-library/jest-dom'`
```bash
# Solution: Install it
npm install --save-dev @testing-library/jest-dom
```

---

## Next Steps

### Expand Test Coverage
1. Add session controller tests
2. Add problem API tests  
3. Add authentication tests
4. Add component integration tests
5. Add E2E tests (Playwright/Cypress)

### Implement Test Data Factories
```javascript
// test/factories/problemFactory.js
export const createProblem = (overrides = {}) => ({
  title: 'Two Sum',
  difficulty: 'easy',
  category: 'arrays',
  ...overrides
});
```

### Add Test Database Seeding
```javascript
// test/helpers/dbHelper.js
export const seedTestData = async () => {
  await Problem.create([
    createProblem({ title: 'Test Problem 1' }),
    createProblem({ title: 'Test Problem 2' })
  ]);
};
```

---

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Vitest Documentation](https://vitest.dev/guide/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)

---

**Current Status:** ✅ Testing infrastructure set up with sample tests  
**Goal:** 60% overall code coverage before production deployment
