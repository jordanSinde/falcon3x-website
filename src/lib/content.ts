import { getCollection } from "astro:content";
import { catalogKeys, entryPath, type Catalog } from "./site";

export async function published<C extends Catalog>(category: C) {
  const entries = await getCollection(category);
  return entries
    .filter(({ data }) => !data.draft)
    .sort((a, b) => a.data.order - b.data.order);
}

export async function relatedLinks(paths: string[]) {
  const links = (
    await Promise.all(
      catalogKeys.map(async (category) =>
        (await published(category)).map(({ id, data }) => ({
          title: data.title,
          href: entryPath(category, id),
        })),
      ),
    )
  ).flat();
  return paths.flatMap((path) => links.filter((link) => link.href === path));
}
