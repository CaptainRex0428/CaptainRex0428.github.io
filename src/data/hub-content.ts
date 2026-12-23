import { getCollection } from 'astro:content';
import { getContentSlug } from '@/utils/contentSlug';
import { getHeroImage } from '@/utils/heroImage';

type Repository = { title: string; url: string };

// Only actual repository links count. Legacy imports can wrap the destination in a Zhihu redirect.
function repositoryLinks(body: string): Repository[] {
  const found = new Map<string, Repository>();
  for (const [link] of body.matchAll(/https:\/\/(?:github\.com|link\.zhihu\.com)\/[^\s<>\])"]+/gi)) {
    let target = new URL(link);
    if (target.hostname === 'link.zhihu.com') {
      const destination = target.searchParams.get('target');
      if (!destination || !/^https:\/\/github\.com\//i.test(destination)) continue;
      target = new URL(destination);
    }
    const repo = target.pathname.match(/^\/([\w.-]+\/[\w.-]+?)\/?$/)?.[1]?.replace(/\.git$/i, '');
    if (!repo) continue;
    found.set(repo.toLowerCase(), { title: repo, url: `https://github.com/${repo}` });
  }
  return [...found.values()];
}

export async function getHubContent() {
  const [posts, series] = await Promise.all([
    getCollection('blog', post => post.data.published),
    getCollection('blogSeries'),
  ]);
  const memberships = new Map<string, { project: string; series: string; image?: string }>();
  for (const entry of series) {
    const slug = getContentSlug(entry);
    for (const id of entry.data.items) {
      memberships.set(id, {
        project: slug === 'restarengine-devlog' ? 'restartengine' : slug,
        series: entry.data.title,
        image: entry.data.coverImage,
      });
    }
  }

  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id))
    .map(post => {
      const slug = getContentSlug(post);
      const group = memberships.get(slug);
      return {
        post,
        // The existing bookmark uses the full engine name. Do not change the published blog URL.
        id: slug.replace(/^restarengine-devlog-/, 'restartengine-devlog-'),
        date: post.data.date.toISOString().slice(0, 10),
        path: `/blog/${slug}/`,
        project: group?.project ?? 'other',
        series: group?.series ?? '其他文章',
        image: getHeroImage(post) ?? group?.image ?? '',
        references: repositoryLinks(post.body ?? ''),
        featured: /^restarengine-devlog-0[123]$/.test(slug),
      };
    });
}
