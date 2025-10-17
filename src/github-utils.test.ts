import { describe, it, expect } from 'vitest';
import { buildSearchQuery, getDateRange, isInDateRange } from './github-utils.js';

describe('GitHub Utils', () => {
  describe('getDateRange', () => {
    it('should return formatted date range', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const dateRange = getDateRange(startDate, endDate);

      expect(dateRange).toEqual({
        start: '2023-01-01',
        end: '2023-12-31',
      });
    });
  });

  describe('buildSearchQuery', () => {
    it('should build query with author and type', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const query = buildSearchQuery('test-org', startDate, endDate, {
        author: 'testuser',
        type: 'pull-request',
      });

      expect(query).toContain('org:test-org');
      expect(query).toContain('author:testuser');
      expect(query).toContain('is:pull-request');
      expect(query).toContain('created:2023-01-01..2023-12-31');
    });

    it('should build query with reviewedBy', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const query = buildSearchQuery('test-org', startDate, endDate, {
        reviewedBy: 'testuser',
        type: 'pull-request',
      });

      expect(query).toContain('reviewed-by:testuser');
      expect(query).toContain('is:pull-request');
    });

    it('should build query with commenter', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const query = buildSearchQuery('test-org', startDate, endDate, {
        commenter: 'testuser',
        type: 'issue',
      });

      expect(query).toContain('commenter:testuser');
      expect(query).toContain('is:issue');
    });

    it('should build query with mentions', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const query = buildSearchQuery('test-org', startDate, endDate, {
        mentions: 'testuser',
        type: 'issue',
      });

      expect(query).toContain('mentions:testuser');
      expect(query).toContain('is:issue');
    });
  });

  describe('isInDateRange', () => {
    it('should return true for date within range', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const result = isInDateRange('2023-06-15T12:00:00Z', startDate, endDate);

      expect(result).toBe(true);
    });

    it('should return false for date before range', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const result = isInDateRange('2022-12-31T12:00:00Z', startDate, endDate);

      expect(result).toBe(false);
    });

    it('should return false for date after range', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const result = isInDateRange('2024-01-01T12:00:00Z', startDate, endDate);

      expect(result).toBe(false);
    });

    it('should return true for date at start boundary', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const result = isInDateRange('2023-01-01T00:00:00Z', startDate, endDate);

      expect(result).toBe(true);
    });

    it('should return true for date at end boundary', () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      const result = isInDateRange('2023-12-31T23:59:59Z', startDate, endDate);

      expect(result).toBe(true);
    });
  });
});
