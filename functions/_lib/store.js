// 文章数据层：优先用 Cloudflare KV（绑定名 ARTICLES）
// 没绑 KV 时退化成只读的内置示例文章（content/seed.json），保证导入仓库后站点立刻能看。

import seed from '../../content/seed.json';

export const SEED = seed || [];

export function hasStore(env) {
  return !!(env && env.ARTICLES && typeof env.ARTICLES.list === 'function');
}

function byDateDesc(a, b) {
  return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
}

export async function readAll(env) {
  if (!hasStore(env)) return SEED.slice().sort(byDateDesc);
  const out = [];
  let cursor;
  do {
    const list = await env.ARTICLES.list({ prefix: 'article:', cursor });
    for (const key of list.keys) {
      const raw = await env.ARTICLES.get(key.name);
      if (!raw) continue;
      try { out.push(JSON.parse(raw)); } catch (e) { /* 跳过坏数据 */ }
    }
    cursor = list.list_complete ? undefined : list.cursor;
  } while (cursor);
  return out.sort(byDateDesc);
}

export async function readOne(env, id) {
  if (!hasStore(env)) {
    return SEED.find(function (a) { return a.id === id; }) || null;
  }
  const raw = await env.ARTICLES.get('article:' + id);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

export async function writeOne(env, article) {
  await env.ARTICLES.put('article:' + article.id, JSON.stringify(article), {
    metadata: { updatedAt: article.updatedAt }
  });
}

export async function removeOne(env, id) {
  await env.ARTICLES.delete('article:' + id);
}

export const STORE_HINT = '尚未绑定 KV 存储（变量名 ARTICLES），当前只能查看内置示例文章，无法保存。';
