import { Octokit } from '@octokit/rest';
import { Config } from './config.js';
import { GitHubMetrics } from './types.js';
import { buildSearchQuery, isInDateRange } from './github-utils.js';

export class GitHubClient {
  private octokit: Octokit;
  private org: string;
  private startDate: Date;
  private endDate: Date;
  private username: string | null = null;

  constructor(config: Config) {
    this.octokit = new Octokit({
      auth: config.github.token,
    });
    this.org = config.github.org;
    this.startDate = new Date(config.report.startDate);
    this.endDate = new Date(config.report.endDate);
  }

  private async getAuthenticatedUser(): Promise<string> {
    if (!this.username) {
      const { data } = await this.octokit.users.getAuthenticated();
      this.username = data.login;
    }
    return this.username;
  }

  private async collectPullRequestMetrics(
    username: string,
    metrics: GitHubMetrics,
  ): Promise<void> {
    console.log('Collecting pull request metrics...');

    const query = buildSearchQuery(this.org, this.startDate, this.endDate, {
      author: username,
      type: 'pull-request',
    });

    const prs = await this.octokit.paginate(
      this.octokit.search.issuesAndPullRequests,
      {
        q: query,
        per_page: 100,
      },
    );

    for (const pr of prs) {
      if (!isInDateRange(pr.created_at, this.startDate, this.endDate)) continue;

      metrics.pullRequests.opened++;

      const [owner, repo] = pr.repository_url.split('/').slice(-2);

      const prDetails = await this.octokit.pulls.get({
        owner,
        repo,
        pull_number: pr.number,
      });

      if (prDetails.data.merged_at) {
        metrics.pullRequests.merged++;
      } else if (prDetails.data.state === 'closed') {
        metrics.pullRequests.closed++;
      }

      metrics.commits.repositories.add(`${owner}/${repo}`);

      const comments = await this.octokit.paginate(
        this.octokit.issues.listComments,
        {
          owner,
          repo,
          issue_number: pr.number,
          per_page: 100,
        },
      );

      metrics.pullRequests.comments += comments.filter(
        (c) => c.user?.login === username,
      ).length;

      const reviewComments = await this.octokit.paginate(
        this.octokit.pulls.listReviewComments,
        {
          owner,
          repo,
          pull_number: pr.number,
          per_page: 100,
        },
      );

      metrics.pullRequests.reviewComments += reviewComments.filter(
        (c) => c.user?.login === username,
      ).length;
    }

    console.log(`Found ${metrics.pullRequests.opened} pull requests`);
  }

  private async collectReviewMetrics(
    username: string,
    metrics: GitHubMetrics,
  ): Promise<void> {
    console.log('Collecting code review metrics...');

    const query = buildSearchQuery(this.org, this.startDate, this.endDate, {
      reviewedBy: username,
      type: 'pull-request',
    });

    const prs = await this.octokit.paginate(
      this.octokit.search.issuesAndPullRequests,
      {
        q: query,
        per_page: 100,
      },
    );

    for (const pr of prs) {
      const [owner, repo] = pr.repository_url.split('/').slice(-2);

      const reviews = await this.octokit.paginate(
        this.octokit.pulls.listReviews,
        {
          owner,
          repo,
          pull_number: pr.number,
          per_page: 100,
        },
      );

      const userReviews = reviews.filter((r) => r.user?.login === username);

      for (const review of userReviews) {
        if (
          !review.submitted_at ||
          !isInDateRange(review.submitted_at, this.startDate, this.endDate)
        )
          continue;

        metrics.reviews.total++;

        switch (review.state) {
          case 'APPROVED':
            metrics.reviews.approved++;
            break;
          case 'CHANGES_REQUESTED':
            metrics.reviews.changesRequested++;
            break;
          case 'COMMENTED':
            metrics.reviews.commented++;
            break;
        }
      }
    }

    console.log(`Found ${metrics.reviews.total} code reviews`);
  }

  private async collectIssueMetrics(
    username: string,
    metrics: GitHubMetrics,
  ): Promise<void> {
    console.log('Collecting issue metrics...');

    // Issues opened by user
    const openedQuery = buildSearchQuery(
      this.org,
      this.startDate,
      this.endDate,
      {
        author: username,
        type: 'issue',
      },
    );

    const openedIssues = await this.octokit.paginate(
      this.octokit.search.issuesAndPullRequests,
      {
        q: openedQuery,
        per_page: 100,
      },
    );

    for (const issue of openedIssues) {
      if (!isInDateRange(issue.created_at, this.startDate, this.endDate))
        continue;
      metrics.issues.opened++;

      if (
        issue.state === 'closed' &&
        issue.closed_at &&
        isInDateRange(issue.closed_at, this.startDate, this.endDate)
      ) {
        metrics.issues.closed++;
      }
    }

    // Issue comments by user
    const commentedQuery = buildSearchQuery(
      this.org,
      this.startDate,
      this.endDate,
      {
        commenter: username,
        type: 'issue',
      },
    );

    const commentedIssues = await this.octokit.paginate(
      this.octokit.search.issuesAndPullRequests,
      {
        q: commentedQuery,
        per_page: 100,
      },
    );

    for (const issue of commentedIssues) {
      const [owner, repo] = issue.repository_url.split('/').slice(-2);

      const comments = await this.octokit.paginate(
        this.octokit.issues.listComments,
        {
          owner,
          repo,
          issue_number: issue.number,
          per_page: 100,
        },
      );

      metrics.issues.comments += comments.filter(
        (c) =>
          c.user?.login === username &&
          isInDateRange(c.created_at, this.startDate, this.endDate),
      ).length;
    }

    console.log(
      `Found ${metrics.issues.opened} issues opened, ${metrics.issues.comments} comments`,
    );
  }

  private async collectCommitMetrics(
    username: string,
    metrics: GitHubMetrics,
  ): Promise<void> {
    console.log('Collecting commit metrics...');

    const repos = await this.octokit.paginate(this.octokit.repos.listForOrg, {
      org: this.org,
      per_page: 100,
    });

    console.log(`Scanning ${repos.length} repositories...`);

    for (const repo of repos) {
      try {
        const commits = await this.octokit.paginate(
          this.octokit.repos.listCommits,
          {
            owner: this.org,
            repo: repo.name,
            author: username,
            since: this.startDate.toISOString(),
            until: this.endDate.toISOString(),
            per_page: 100,
          },
        );

        if (commits.length > 0) {
          metrics.commits.total += commits.length;
          metrics.commits.repositories.add(`${this.org}/${repo.name}`);
        }
      } catch (error: any) {
        if (error.status === 409) {
          // Empty repository, skip
          continue;
        }
        console.warn(
          `Warning: Could not fetch commits for ${repo.name}: ${error.message}`,
        );
      }
    }

    console.log(
      `Found ${metrics.commits.total} commits across ${metrics.commits.repositories.size} repositories`,
    );
  }

  private async collectMentionMetrics(
    username: string,
    metrics: GitHubMetrics,
  ): Promise<void> {
    console.log('Collecting mention metrics...');

    // Mentions in PRs
    const prMentionsQuery = buildSearchQuery(
      this.org,
      this.startDate,
      this.endDate,
      {
        mentions: username,
        type: 'pull-request',
      },
    );

    const prMentions = await this.octokit.paginate(
      this.octokit.search.issuesAndPullRequests,
      {
        q: prMentionsQuery,
        per_page: 100,
      },
    );

    metrics.collaborationMetrics.mentionedInPRs = prMentions.length;

    // Mentions in issues
    const issueMentionsQuery = buildSearchQuery(
      this.org,
      this.startDate,
      this.endDate,
      {
        mentions: username,
        type: 'issue',
      },
    );

    const issueMentions = await this.octokit.paginate(
      this.octokit.search.issuesAndPullRequests,
      {
        q: issueMentionsQuery,
        per_page: 100,
      },
    );

    metrics.collaborationMetrics.mentionedInIssues = issueMentions.length;

    console.log(
      `Found ${metrics.collaborationMetrics.mentionedInPRs} PR mentions, ${metrics.collaborationMetrics.mentionedInIssues} issue mentions`,
    );
  }

  async collectMetrics(): Promise<GitHubMetrics> {
    console.log('Fetching GitHub metrics...');
    const username = await this.getAuthenticatedUser();
    console.log(`Authenticated as: ${username}`);

    const metrics: GitHubMetrics = {
      pullRequests: {
        opened: 0,
        merged: 0,
        closed: 0,
        comments: 0,
        reviewComments: 0,
      },
      reviews: {
        total: 0,
        approved: 0,
        changesRequested: 0,
        commented: 0,
        averageCommentsPerReview: 0,
      },
      issues: {
        opened: 0,
        closed: 0,
        comments: 0,
      },
      commits: {
        total: 0,
        repositories: new Set<string>(),
      },
      collaborationMetrics: {
        repositoriesContributedTo: 0,
        mentionedInPRs: 0,
        mentionedInIssues: 0,
      },
    };

    await Promise.all([
      this.collectPullRequestMetrics(username, metrics),
      this.collectReviewMetrics(username, metrics),
      this.collectIssueMetrics(username, metrics),
      this.collectCommitMetrics(username, metrics),
      this.collectMentionMetrics(username, metrics),
    ]);

    // Calculate derived metrics
    if (metrics.reviews.total > 0) {
      metrics.reviews.averageCommentsPerReview =
        metrics.pullRequests.reviewComments / metrics.reviews.total;
    }

    metrics.collaborationMetrics.repositoriesContributedTo =
      metrics.commits.repositories.size;

    console.log('GitHub metrics collection complete!');
    return metrics;
  }
}
