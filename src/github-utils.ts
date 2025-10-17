export function getDateRange(startDate: Date, endDate: Date): { start: string; end: string } {
  return {
    start: startDate.toISOString().split('T')[0],
    end: endDate.toISOString().split('T')[0],
  };
}

export function buildSearchQuery(
  org: string,
  startDate: Date,
  endDate: Date,
  params: {
    author?: string;
    type: 'issue' | 'pull-request';
    reviewedBy?: string;
    commenter?: string;
    mentions?: string;
  },
): string {
  const { start, end } = getDateRange(startDate, endDate);
  const parts: string[] = [`org:${org}`];

  if (params.author) parts.push(`author:${params.author}`);
  if (params.reviewedBy) parts.push(`reviewed-by:${params.reviewedBy}`);
  if (params.commenter) parts.push(`commenter:${params.commenter}`);
  if (params.mentions) parts.push(`mentions:${params.mentions}`);

  parts.push(`is:${params.type}`);
  parts.push(`created:${start}..${end}`);

  return parts.join(' ');
}

export function isInDateRange(date: string, startDate: Date, endDate: Date): boolean {
  const d = new Date(date);
  const endOfDay = new Date(endDate);
  endOfDay.setUTCHours(23, 59, 59, 999);
  return d >= startDate && d <= endOfDay;
}
