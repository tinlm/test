// Living Magazine AI worker. Safe to keep on GitHub: it holds no secrets.
// Needs: AI binding named AI, secret PASSCODE, variable ALLOWED_ORIGIN.
export default {
  async fetch(request, env) {
    const allowed = (env.ALLOWED_ORIGIN || '').trim().toLowerCase().replace(/\/+$/, '');
    const cors = {
      'Access-Control-Allow-Origin': allowed,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'x-passcode, content-type',
    };
    const reply = (data, status = 200) => Response.json(data, { status, headers: cors });

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return reply({ error: 'The worker is running. Use it from the app.' }, 405);
    if (request.headers.get('origin') !== allowed) return reply({ error: 'This address is not allowed.' }, 403);
    if (!env.PASSCODE || request.headers.get('x-passcode') !== env.PASSCODE) return reply({ error: 'Wrong passcode.' }, 401);
    if (!env.AI) return reply({ error: 'Add the Workers AI binding named AI.' }, 500);

    try {
      const form = await request.formData();
      const packed = new Response(form);
      const result = await env.AI.run('@cf/black-forest-labs/flux-2-klein-4b', {
        multipart: { body: packed.body, contentType: packed.headers.get('content-type') },
      });
      return reply({ image: result.image });
    } catch (err) {
      return reply({ error: 'AI error: ' + err.message }, 500);
    }
  },
};
