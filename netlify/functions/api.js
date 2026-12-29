/**
 * Netlify Function entry point for the Express backend.
 *
 * Wraps the compiled Express app with serverless-http. Error responses from
 * this wrapper degrade to a generic JSON body: never echo `error.message` or
 * a stack trace to clients, and never reply with a wildcard CORS origin
 * (credentials are allowed by the API).
 */

const serverless = require('serverless-http');
const path = require('path');

// Path to the built backend netlify entry point
const backendEntryPath = path.join(__dirname, '..', '..', 'backend', 'dist', 'netlify-entry.js');

let handler;

async function loadHandler() {
  if (!handler) {
    try {
      // Import the built backend
      const backendModule = require(backendEntryPath);
      const app = backendModule.default || backendModule;

      // Wrap with serverless-http
      handler = serverless(app, {
        binary: false,
        request: (event) => event,
        response: (response) => response,
      });
    } catch (error) {
      console.error('Failed to load backend:', error);
      throw error;
    }
  }
  return handler;
}

function allowedOrigins() {
  return [process.env.CORS_ORIGINS, process.env.FRONTEND_URL, process.env.APP_URL]
    .filter(Boolean)
    .flatMap((value) => String(value).split(','))
    .map((value) => value.trim())
    .filter((value) => value && value !== '*');
}

function corsHeaders(event) {
  const headers = (event && event.headers) || {};
  const origin = headers.origin || headers.Origin || '';
  if (!origin) return {};
  const allowed = allowedOrigins();
  let originOk = allowed.includes(origin);
  if (!originOk) {
    try {
      const originHost = new URL(origin).hostname.toLowerCase();
      originOk = allowed.some((item) => {
        try {
          const allowedHost = new URL(item).hostname.toLowerCase();
          return originHost === allowedHost || originHost.endsWith('.' + allowedHost);
        } catch {
          return false;
        }
      });
    } catch {
      originOk = false;
    }
  }
  if (!originOk) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token, X-API-Key, X-Requested-With',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    Vary: 'Origin',
  };
}

exports.handler = async (event, context) => {
  const headers = corsHeaders(event);
  const method = String((event && event.httpMethod) || '').toUpperCase();
  if (method === 'OPTIONS') {
    return { statusCode: 204, body: '', headers };
  }
  try {
    const serverlessHandler = await loadHandler();
    return await serverlessHandler(event, context);
  } catch (error) {
    console.error('Function error:', error && error.message ? error.message : error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: {
          code: 'internal_error',
          message: 'Something went wrong on our end',
        },
      }),
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };
  }
};
