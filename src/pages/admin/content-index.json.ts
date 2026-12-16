import type { APIRoute } from 'astro';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';

export const prerender = true;

// Only the metadata required by the two admin dashboards. No raw Markdown,
// tokens, private credentials, or full content blocks in this static index.
const groups = ['du-an', 'can-ho', 'nha-dat-tho-cu', 'bai-viet'];
const keys = ['title','transaction','status','listingStatus','showOnHome','featured','featuredOrder',
  'createdAt','date','price','priceValue','area','areaValue','address','location','district','ward','oldWard','project','image','highlightTags','focusKeyword','secondaryKeywords',
  'seoTitle','seoDescription','description','contentVideoUrl','category','newsUrlCategory'];

async function walk(dir: string): Promise<string[]> {
  const children = await readdir(dir, { withFileTypes: true });
  const paths = await Promise.all(children.map(async child => {
    const path = join(dir, child.name);
    return child.isDirectory() ? walk(path) : child.isFile() && /\.md$/i.test(child.name) ? [path] : [];
  }));
  return paths.flat();
}
function revision() {
  try { return execFileSync('git', ['rev-parse','HEAD'], { encoding: 'utf8' }).trim(); }
  catch { return process.env.GITHUB_SHA || process.env.CF_PAGES_COMMIT_SHA || ''; }
}
export const GET: APIRoute = async () => {
  const head = revision();
  const entries = [];
  const errors = [];
  for (const group of groups) {
    for (const file of (await walk(join('src','content',group))).sort()) {
      const path = file.replace(/\\/g, '/');
      try {
        const raw = await readFile(file, 'utf8');
        const match = raw.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---(?:[ \t]*\r?\n|$)/);
        if (!match) throw new Error('Missing frontmatter');
        const data = parse(match[1]) || {};
        if (typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid frontmatter');
        const d = Object.fromEntries(keys.filter(key => Object.prototype.hasOwnProperty.call(data, key)).map(key => [key, data[key]]));
        entries.push({ path, d });
      } catch (error) {
        errors.push({ path, message: error instanceof Error ? error.message : String(error) });
      }
    }
  }
  const categoryPins = JSON.parse(await readFile(join('src','data','category-pins.json'),'utf8'));
  return new Response(JSON.stringify({ version: 1, head, generatedAt: new Date().toISOString(), entries, errors, categoryPins }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' },
  });
};
