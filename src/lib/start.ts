import type { SectionArticle } from './lagom';

// The article a project page says to read first (ADR-0010), found among the
// project's own articles by its address. scripts/check-projects.mjs already
// refuses a start that names no article; this throws too, so a page is never
// built with a start that leads nowhere.
export function startOf(articles: SectionArticle[], href: string, project: string) {
  const article = articles.find(item => item.href === href);
  if (!article) throw new Error(`Project ${project} starts at ${href}, which is not one of its articles`);
  return { title: article.entry.data.title, href, number: String(article.entry.data.order).padStart(2, '0') };
}
