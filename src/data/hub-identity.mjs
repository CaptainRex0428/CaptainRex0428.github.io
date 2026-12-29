// Shared stable namespace. Published Astro IDs are already used in bookmarks.
export const siteProject = 'captainrex-hub';
export function siteKnowledgeId(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id)) throw Error('Invalid site item ID');
  return id;
}
