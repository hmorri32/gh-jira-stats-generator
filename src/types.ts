export interface GitHubMetrics {
  pullRequests: {
    opened: number;
    merged: number;
    closed: number;
    comments: number;
    reviewComments: number;
  };
  reviews: {
    total: number;
    approved: number;
    changesRequested: number;
    commented: number;
    averageCommentsPerReview: number;
  };
  issues: {
    opened: number;
    closed: number;
    comments: number;
  };
  commits: {
    total: number;
    repositories: Set<string>;
  };
  collaborationMetrics: {
    repositoriesContributedTo: number;
    mentionedInPRs: number;
    mentionedInIssues: number;
  };
  temporalData: {
    contributionsByQuarter: Map<string, number>;
    contributionsByMonth: Map<string, number>;
  };
}

export interface JiraMetrics {
  tickets: {
    completed: number;
    created: number;
    inProgress: number;
  };
  storyPoints: {
    completed: number;
    average: number;
  };
  ticketsByType: Map<string, number>;
  ticketsByPriority: Map<string, number>;
}

export interface PromotionReport {
  github: GitHubMetrics;
  jira: JiraMetrics;
  dateRange: {
    start: string;
    end: string;
  };
  generatedAt: string;
}
