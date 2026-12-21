// 2s.au: the short address printed inside the QR codes. It forwards
// /<ending> to the same path on the site and stores nothing.
// strict-transport-security: a browser that has opened one 2s.au link asks only over https from
// then on, for 180 days, as the site itself says for its own address (tada2you src/worker.js).
// Without it, a later plain http:// link on a hostile Wi-Fi could be sent anywhere (testing
// round 3, 21 December 2026). Every name under 2s.au (s.2s.au, staging.2s.au) is https too.
const HEADERS = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'strict-transport-security': 'max-age=15552000; includeSubDomains' };
// Deliberately loose: the site alone decides which endings exist. A link
// pasted at the end of a chat message can keep the full stop, a comma, a
// closing bracket or quote: those marks never belong to an ending and are left off.
// The site's icons, so a browser or chat app that asks 2s.au itself for an
// icon gets the tada2you logo instead of "Not found" (Kieran, 6 December).
// The older iOS name has no file of its own on the site.
const ICONS = { '/favicon.ico': '/favicon.ico', '/favicon.svg': '/favicon.svg',
    '/apple-touch-icon.png': '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png': '/apple-touch-icon.png' };
const ENDING = /^\/([A-Za-z0-9-]{1,32})(?:[.,;:!)\]'"*]|%22|%27|%E2%80%9[89CD]|%E2%80%A6)*\/?$/i;

// The site's address from the settings, or null when missing or malformed.
export function targetOrigin(env) {
    try {
        const url = new URL(env.TARGET_ORIGIN);
        return /^https?:$/.test(url.protocol) && url.origin === String(env.TARGET_ORIGIN).replace(/\/$/, '') ? url.origin : null;
    } catch { return null; }
}

export default {
    fetch(request, env) {
        const head = request.method === 'HEAD';
        const reply = (body, status, headers = {}) => new Response(head ? null : body, { status, headers: { ...HEADERS, ...headers } });
        if (request.method !== 'GET' && !head) return reply('Method not allowed\n', 405, { allow: 'GET, HEAD' });

        const { pathname } = new URL(request.url);
        // Every bot may follow a link (Kieran, 25 November): a chat app that
        // obeys robots.txt then shows the card's preview for a 2s.au link
        // shared by hand. x-robots-tag still keeps the links out of searches.
        if (pathname === '/robots.txt') return reply('User-agent: *\nAllow: /\n', 200, { 'content-type': 'text/plain; charset=utf-8' });
        const target = targetOrigin(env);
        if (pathname === '/health') {
            return reply(JSON.stringify({ ok: !!target, target }) + '\n', target ? 200 : 500, { 'content-type': 'application/json; charset=utf-8' });
        }
        if (Object.hasOwn(ICONS, pathname)) {
            if (!target) return reply('TARGET_ORIGIN is not set\n', 500);
            return reply(null, 302, { location: target + ICONS[pathname] });
        }
        const ending = pathname === '/' ? [null, ''] : pathname.match(ENDING);
        if (!ending) return reply('Not found\n', 404);
        if (!target) return reply('TARGET_ORIGIN is not set\n', 500);
        // 302, never 301: the destination must stay changeable. Query strings are dropped.
        // The ending goes on as it came: the site answers at one spelling of each address
        // (a card's in capitals, as in its QR code) and forwards any other to it.
        return reply(null, 302, { location: target + '/' + ending[1] });
    }
};
