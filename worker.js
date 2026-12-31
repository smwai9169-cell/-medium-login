// Medium Site login helper. DEMO accounts only.
// The Deriv token stays here and is never sent to the web page or saved.
const APP_ID = '35oniwEGWUiWMK8MDecEt';
const REDIRECT = 'https://smwai9169-cell.github.io/medium-site/';
const ORIGIN = 'https://smwai9169-cell.github.io';
const API = 'https://api.derivws.com/trading/v1/options/accounts';

export default {
  async fetch(request) {
    const headers = {
      'Access-Control-Allow-Origin': ORIGIN,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Cache-Control': 'no-store'
    };
    const reply = (body, status = 200) => Response.json(body, { status, headers });
    if (request.method === 'OPTIONS') return new Response(null, { headers });
    if (request.method !== 'POST') return new Response('Medium Site login helper is running.');
    if (request.headers.get('Origin') !== ORIGIN) return reply({ error: 'Not allowed' }, 403);
    try {
      const { code, verifier } = await request.json();
      const tokenRes = await fetch('https://auth.deriv.com/oauth2/token', {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: APP_ID,
          code,
          code_verifier: verifier,
          redirect_uri: REDIRECT
        })
      });
      const token = (await tokenRes.json()).access_token;
      if (!token) return reply({ error: 'Login failed. Try again.' }, 401);

      const auth = { Authorization: 'Bearer ' + token, 'Deriv-App-ID': APP_ID };
      const list = (await (await fetch(API, { headers: auth })).json()).data || [];
      const demo = list.find(a => a.account_type === 'demo');
      if (!demo) return reply({ error: 'No demo account found.' }, 404);

      const otp = await (await fetch(`${API}/${demo.account_id}/otp`, { method: 'POST', headers: auth })).json();
      const url = otp.data && otp.data.url;
      // Safety check: refuse anything that is not a demo connection.
      if (!url || !url.includes('/ws/demo')) return reply({ error: 'Demo connection not available.' }, 502);
      return reply({ url });
    } catch (e) {
      return reply({ error: 'Something went wrong.' }, 500);
    }
  }
};
