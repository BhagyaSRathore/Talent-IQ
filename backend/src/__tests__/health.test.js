/**
 * Health Endpoint Tests
 * Tests for the /health endpoint
 */

import request from 'supertest';
import { app } from '../server.js'; // You'll need to export app from server.js

describe('Health Endpoint', () => {
  describe('GET /health', () => {
    it('should return 200 status', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
    });

    it('should return ok status', async () => {
      const response = await request(app).get('/health');
      expect(response.body.status).toBe('ok');
    });

    it('should include timestamp', async () => {
      const response = await request(app).get('/health');
      expect(response.body.timestamp).toBeDefined();
      expect(new Date(response.body.timestamp)).toBeInstanceOf(Date);
    });

    it('should include uptime', async () => {
      const response = await request(app).get('/health');
      expect(response.body.uptime).toBeDefined();
      expect(typeof response.body.uptime).toBe('number');
      expect(response.body.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should include environment', async () => {
      const response = await request(app).get('/health');
      expect(response.body.environment).toBeDefined();
      expect(response.body.environment).toBe('test');
    });

    it('should include feature availability', async () => {
      const response = await request(app).get('/health');
      expect(response.body.features).toBeDefined();
      expect(response.body.features).toHaveProperty('authentication');
      expect(response.body.features).toHaveProperty('videoChat');
      expect(response.body.features).toHaveProperty('codeExecution');
    });
  });
});
