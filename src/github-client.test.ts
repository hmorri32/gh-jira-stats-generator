import { describe, it, expect, beforeEach } from 'vitest';
import { GitHubClient } from './github-client.js';
import { Config } from './config.js';

describe('GitHubClient', () => {
  let mockConfig: Config;

  beforeEach(() => {
    mockConfig = {
      github: {
        token: 'test-token',
        org: 'test-org',
      },
      jira: {
        host: 'test.atlassian.net',
        email: 'test@test.com',
        apiToken: 'test-jira-token',
      },
      report: {
        startDate: '2023-01-01',
        endDate: '2023-12-31',
        outputFile: 'test.md',
      },
    };
  });

  describe('constructor', () => {
    it('should initialize with config', () => {
      const client = new GitHubClient(mockConfig);
      expect(client).toBeInstanceOf(GitHubClient);
    });
  });
});
