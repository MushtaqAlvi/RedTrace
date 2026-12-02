export const uid = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;
export const ticketKey = (instanceUrl: string, issueId: number) => `${instanceUrl.replace(/\/$/, '')}#${issueId}`;
