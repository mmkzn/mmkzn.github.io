// 共享工具：鉴权 token、JSON 响应、请求体解析
// 运行环境：Cloudflare Pages Functions / Workers 运行时

const encoder = new TextEncoder();

function b64urlEncode(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  bytes.forEach(function (b) { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) { str += '='; }
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) { out[i] = bin.charCodeAt(i); }
  return out;
}

async function hmacSign(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return b64urlEncode(sig);
}

// 签名密钥：优先 TOKEN_SECRET，没配就退化成管理员密码（少配一个变量也能跑）
export function signingSecret(env) {
  return env.TOKEN_SECRET || env.ADMIN_PASSWORD || '';
}

// 后台是否已具备登录条件
export function adminReady(env) {
  return !!env.ADMIN_PASSWORD;
}

// 签发 token：`过期时间戳.签名`，签名由 TOKEN_SECRET 对时间戳做 HMAC-SHA256
export async function makeToken(secret, ttlSeconds) {
  const exp = Date.now() + ttlSeconds * 1000;
  const sig = await hmacSign(secret, String(exp));
  return exp + '.' + sig;
}

// 校验 token：结构、过期时间、签名一致（定长比对，避免时序泄露）
export async function verifyToken(secret, token) {
  if (!secret || !token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const expStr = parts[0];
  const exp = Number(expStr);
  if (!exp || Number.isNaN(exp) || Date.now() > exp) return false;
  const expected = await hmacSign(secret, expStr);
  const a = b64urlDecode(parts[1]);
  const b = b64urlDecode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) { diff |= a[i] ^ b[i]; }
  return diff === 0;
}

// 从 Authorization 头取 Bearer token
export function bearerToken(request) {
  const h = request.headers.get('Authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

export function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function readBody(request) {
  try { return await request.json(); } catch (e) { return null; }
}

export function formatDate(d) {
  const pad = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
}
