// GET  /api/articles   公开：文章列表（摘要，不含正文）
// POST /api/articles   鉴权：新建文章
import { json, readBody, verifyToken, bearerToken, formatDate, signingSecret } from '../_lib/auth.js';
import { readAll, writeOne, hasStore, STORE_HINT } from '../_lib/store.js';

export async function onRequestGet({ env }) {
  const articles = await readAll(env);
  const publicList = articles.map(function (a) {
    return {
      id: a.id,
      title: a.title,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt || a.createdAt,
      excerpt: (a.body || '').replace(/\s+/g, ' ').trim().slice(0, 80)
    };
  });
  return json({ ok: true, readonly: !hasStore(env), articles: publicList });
}

export async function onRequestPost({ request, env }) {
  const authed = await verifyToken(signingSecret(env), bearerToken(request));
  if (!authed) {
    return json({ ok: false, error: '未登录或登录已过期' }, 401);
  }
  if (!hasStore(env)) {
    return json({ ok: false, error: STORE_HINT }, 409);
  }
  const body = await readBody(request);
  const title = (body && body.title || '').trim();
  const content = (body && body.body || '').trim();
  if (!title || !content) {
    return json({ ok: false, error: '标题和正文都不能为空' }, 400);
  }
  const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const now = formatDate(new Date());
  const article = { id: id, title: title, body: content, createdAt: now, updatedAt: now };
  await writeOne(env, article);
  return json({ ok: true, article: article });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: { Allow: 'GET, POST, OPTIONS' } });
}
