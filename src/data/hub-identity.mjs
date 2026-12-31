// Shared stable namespace. Published Astro IDs are already used in bookmarks.
export const siteProject = 'captainrex-hub';
export const sdcProject = 'f2a35e87-bb40-4670-a0eb-ebef33299dff';

export function isSdcManual({row,kind}) {
  return row.projectId===sdcProject && row.entry.type==='knowledge' &&
    (kind==='article'||kind==='solution');
}
export function siteKnowledgeId(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id)) throw Error('Invalid site item ID');
  return id;
}
