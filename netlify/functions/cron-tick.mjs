/**
 * Netlify Scheduled Function — drives the backend scheduler tick.
 *
 * Serverless functions do not keep a process alive, so the API's in-process
 * schedulers (digest, follow-ups, invoice overdue, webhook retries...) never
 * run on Netlify. Configure this function's schedule (Netlify UI or deploy
 * config) and set:
 *   APP_URL      public base URL of the site (e.g. https://app.example.com)
 *   CRON_SECRET  same secret configured on the API function
 *
 * The endpoint is idempotent; Netlify retries are safe.
 */
export const config = {
  schedule: '*/5 * * * *',
};

export default async () => {
  const base = (process.env.APP_URL || process.env.URL || '').replace(/\/+$/, '');
  const secret = process.env.CRON_SECRET || '';
  if (!base || !secret) {
    console.error('cron-tick: APP_URL/URL or CRON_SECRET is not configured; skipping tick');
    return new Response(JSON.stringify({ ok: false, error: 'cron_not_configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  try {
    const response = await fetch(`${base}/api/v1/cron/tick`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-cron-secret': secret,
      },
      body: '{}',
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) {
      console.error(`cron-tick: backend responded ${response.status}`);
    }
    return new Response(await response.text(), {
      status: response.ok ? 200 : 502,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('cron-tick: request failed', error && error.message ? error.message : error);
    return new Response(JSON.stringify({ ok: false, error: 'cron_request_failed' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
