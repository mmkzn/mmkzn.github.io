// POST /api/login  校验管理员密码，返回有时效的 token
import { json, readBody, makeToken, signingSecret, adminReady } from '../_lib/auth.js';

const TTL_SECONDS = 7 * 24 * 3600; // 7 天

export async function onRequestPost({ request, env }) {
  if (!adminReady(env)) {
    return json(
      { ok: false, error: '后台还没设置管理员密码：请在 Cloudflare 项目设置里添加环境变量 ADMIN_PASSWORD。' },
      500
    );
  }
  const body = await readBody(request);
  const password = body && body.password;
  if (password !== env.ADMIN_PASSWORD) {
    return json({ ok: false, error: '密码不对' }, 401);
  }
  const token = await makeToken(signingSecret(env), TTL_SECONDS);
  return json({ ok: true, token, expires: Date.now() + TTL_SECONDS * 1000 });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: { Allow: 'POST, OPTIONS' } });
}
