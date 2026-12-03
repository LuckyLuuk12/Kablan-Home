import type { Handle } from '@sveltejs/kit';

/**
 * - One canonical host: www.kablan.nl permanently (301) redirects to kablan.nl,
 *   keeping the path and query, so search engines don't see duplicate content.
 * - HTML responses declare their charset in the HTTP header, not only in <meta>.
 */
export const handle: Handle = async ({ event, resolve }) => {
  const { url } = event;
  if (url.hostname.startsWith('www.')) {
    const target = new URL(url);
    target.hostname = url.hostname.slice(4);
    target.protocol = 'https:';
    return new Response(null, { status: 301, headers: { location: target.toString() } });
  }

  const response = await resolve(event);
  const type = response.headers.get('content-type');
  if (type?.startsWith('text/html') && !/charset=/i.test(type)) {
    response.headers.set('content-type', 'text/html; charset=utf-8');
  }
  return response;
};
