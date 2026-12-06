// Cloudflare Worker: clean root HTML serving while static assets carry _headers.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') {
      return env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), request));
    }
    return env.ASSETS.fetch(request);
  },
};

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
