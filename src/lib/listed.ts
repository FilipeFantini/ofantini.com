import { getCollection } from 'astro:content';
import type { SectionArticle } from './lagom';

// The projects with one ordered list of articles, in title order, each with
// its articles in article order: the practices (ADR-0005) and the systems
// (ADR-0008). Such a project has a page at /projects/<id>/ and each article
// its own page at /projects/<id>/<slug>/; its articles live in
// src/content/articles/<id>/.
export async function loadListed() {
  const projects = (await getCollection('projects')).filter(project => project.data.kind !== 'platform');
  const entries = await getCollection('articles');
  return projects
    .map(project => {
      const data = project.data;
      if (data.kind === 'platform') throw new Error(`Project ${project.id} is a platform, not a project with one list of articles`);
      const articles = entries
        .filter(entry => entry.data.project.id === project.id)
        .sort((a, b) => a.data.order - b.data.order)
        .map((entry): SectionArticle => {
          const slug = entry.id.split('/').at(-1)!;
          return { entry, slug, href: `/projects/${project.id}/${slug}/` };
        });
      return { id: project.id, data, href: `/projects/${project.id}/`, articles };
    })
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}

export type Listed = Awaited<ReturnType<typeof loadListed>>[number];
export type Practice = Listed & { data: { kind: 'practice' } };
export type System = Listed & { data: { kind: 'system' } };
