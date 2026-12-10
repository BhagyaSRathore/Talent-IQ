import { validateCode } from '../lib/judge0.js';

describe('Judge0 Validation', () => {
  it('validates JavaScript code', () => {
    const result = validateCode('console.log("test")', 'javascript');
    expect(result.isValid).toBe(true);
  });

  it('rejects empty code', () => {
    const result = validateCode('', 'javascript');
    expect(result.isValid).toBe(false);
  });
});
