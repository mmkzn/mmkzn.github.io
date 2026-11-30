// GET    /api/articles/:id   公开：单篇全文
// PUT    /api/articles/:id  鉴权：更新文章
// DELETE /api/articles/:id  鉴权：删除文章
import { json, readBody, verifyToken, bearerToken, formatDate, signingSecret } from '../../_lib/auth.js';
import { readOne, writeOne, removeOne, hasStore, STORE_HINT } from '../../_lib/store.js';

export async function onRequestGet({ env, params }) {
  const article = await readOne(env, params.id);
  if (!article) return json({ ok: false, error: '文章不存在' }, 404);
  return json({ ok: true, article: article });
}

export async function onRequestPut({ request, env, params }) {
  const authed = await verifyToken(signingSecret(env), bearerToken(request));
  if (!authed) return json({ ok: false, error: '未登录或登录已过期' }, 401);
  if (!hasStore(env)) return json({ ok: false, error: STORE_HINT }, 409);
  const article = await readOne(env, params.id);
  if (!article) return json({ ok: false, error: '文章不存在' }, 404);
  const body = await readBody(request);
  const title = (body && body.title || '').trim();
  const content = (body && body.body || '').trim();
  if (!title || !content) return json({ ok: false, error: '标题和正文都不能为空' }, 400);
  article.title = title;
  article.body = content;
  article.updatedAt = formatDate(new Date());
  await writeOne(env, article);
  return json({ ok: true, article: article });
}

export async function onRequestDelete({ request, env, params }) {
  const authed = await verifyToken(signingSecret(env), bearerToken(request));
  if (!authed) return json({ ok: false, error: '未登录或登录已过期' }, 401);
  if (!hasStore(env)) return json({ ok: false, error: STORE_HINT }, 409);
  const article = await readOne(env, params.id);
  if (!article) return json({ ok: false, error: '文章不存在' }, 404);
  await removeOne(env, article.id);
  return json({ ok: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: { Allow: 'GET, PUT, DELETE, OPTIONS' } });
}
