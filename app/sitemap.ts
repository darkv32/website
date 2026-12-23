import type { MetadataRoute } from 'next';
import { getAllBlogPosts } from '@/lib/data';
import { SITE_CONFIG, getFullUrl } from '@/lib/config';

export default function sitemap(): MetadataRoute.Sitemap {
  // The front page carries every section; each section also has a page of its own
  const posts = getAllBlogPosts();
  // The only date the site knows is when a post last changed. The front page lists the latest posts and the blog index lists them all, so those two follow it
  const blogUpdated = new Date(Math.max(...posts.map((post) => Date.parse(post.updatedAt))));

  const paths = ['', '/about', '/experience', '/blog', '/hobbies', '/contact'];
  const staticPages = paths.map((path) => ({
    url: path ? getFullUrl(path) : SITE_CONFIG.baseUrl,
    lastModified: path === '' || path === '/blog' ? blogUpdated : undefined,
  }));

  const blogPages = posts.map((post) => ({
    url: getFullUrl(`/blog/${post.slug}`),
    lastModified: new Date(post.updatedAt),
  }));

  return [...staticPages, ...blogPages];
}
