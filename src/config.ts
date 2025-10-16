import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  github: {
    token: string;
    org: string;
  };
  jira: {
    host: string;
    email: string;
    apiToken: string;
  };
  report: {
    startDate: string;
    endDate: string;
    outputFile: string;
  };
}

function getEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(): Config {
  return {
    github: {
      token: getEnvVar('GITHUB_TOKEN'),
      org: getEnvVar('GITHUB_ORG'),
    },
    jira: {
      host: getEnvVar('JIRA_HOST'),
      email: getEnvVar('JIRA_EMAIL'),
      apiToken: getEnvVar('JIRA_API_TOKEN'),
    },
    report: {
      startDate: getEnvVar('START_DATE'),
      endDate: getEnvVar('END_DATE'),
      outputFile: process.env.OUTPUT_FILE || 'promotion-stats.md',
    },
  };
}
