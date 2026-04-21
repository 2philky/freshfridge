import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const KERNEL_SCRIPT = path.join(ROOT_DIR, 'kernel.sh');
const PORT = Number(process.env.KERNEL_BRIDGE_PORT || 8787);

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  });
  response.end(JSON.stringify(payload));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error('Request body too large'));
        request.destroy();
      }
    });
    request.on('end', () => {
      if (!body.trim()) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    request.on('error', reject);
  });
}

function runKernel(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('bash', [KERNEL_SCRIPT, ...args], {
      cwd: ROOT_DIR,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });

    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({
          stdout: stdout.trim(),
          stderr: stderr.trim(),
        });
        return;
      }

      reject(new Error(stderr.trim() || stdout.trim() || `Kernel command failed with code ${code}`));
    });
  });
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function sanitize(value) {
  return String(value || '').trim();
}

// ── Product image search ─────────────────────────────────────────
const imageCache = new Map();
const IMAGE_CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

function isUsableImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  const blocked = ['bing.com', 'bing.net', 'microsoft.com', 'msn.com', 'favicon', '1x1', 'pixel', 'tracking', 'logo', '.svg', '.gif'];
  return blocked.every((term) => !lower.includes(term));
}

async function searchProductImage(query, retailer) {
  const normalizedQuery = sanitize(query);
  if (!normalizedQuery || normalizedQuery.length < 2) return null;

  const cacheKey = `${retailer || 'all'}:${normalizedQuery}`.toLowerCase();
  const cached = imageCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < IMAGE_CACHE_TTL) {
    return cached.url;
  }

  const searchQuery = retailer && retailer !== 'all'
    ? `${retailer} ${normalizedQuery} product`
    : `${normalizedQuery} product`;

  let imageUrl = null;

  try {
    const res = await fetch(
      `https://www.bing.com/images/search?q=${encodeURIComponent(searchQuery)}&form=HDRSC3&first=1`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      }
    );

    const html = await res.text();

    // Bing encodes JSON with &quot; HTML entities — match both raw and encoded forms
    const patterns = [
      /"murl"\s*:\s*"(https?:\/\/[^"]+)"/g,
      /&quot;murl&quot;\s*:\s*&quot;(https?:\/\/[^&]+)&quot;/g,
    ];
    const urls = [];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(html)) !== null) {
        const url = match[1].replace(/\\u002f/gi, '/').replace(/&amp;/g, '&');
        if (isUsableImageUrl(url)) urls.push(url);
      }
      if (urls.length > 0) break;
    }

    // Prefer images from the retailer's own CDN
    const retailerDomains = {
      costco: ['costco-static.com', 'costco.com', 'costcobusinessdelivery.com'],
    };
    const preferredDomains = retailerDomains[retailer?.toLowerCase()] || [];
    const preferred = urls.find((url) =>
      preferredDomains.some((domain) => url.includes(domain))
    );
    imageUrl = preferred || urls[0] || null;
  } catch {
    // Image search failed — return null gracefully
  }

  imageCache.set(cacheKey, { url: imageUrl, ts: Date.now() });
  return imageUrl;
}

function buildCostcoSearchUrl({ itemNumber, itemName, query }) {
  const combinedQuery = sanitize(query || [itemNumber, itemName].filter(Boolean).join(' '));
  return `https://www.costco.com/CatalogSearch?dept=All&keyword=${encodeURIComponent(combinedQuery)}`;
}

async function getKernelStatus() {
  const apiKeyConfigured = Boolean(process.env.KERNEL_API_KEY);

  try {
    const authResult = await runKernel(['auth', '--no-color']);
    const authText = `${authResult.stdout}\n${authResult.stderr}`.toLowerCase();
    const authenticated = apiKeyConfigured
      || (!authText.includes('not logged in') && !authText.includes('no active session'));

    return {
      available: true,
      authenticated,
      apiKeyConfigured,
      authMode: apiKeyConfigured ? 'api_key' : 'login',
      authSummary: authResult.stdout || 'Kernel CLI is available.',
    };
  } catch (error) {
    return {
      available: true,
      authenticated: apiKeyConfigured,
      apiKeyConfigured,
      authMode: apiKeyConfigured ? 'api_key' : 'login',
      authSummary: error.message,
    };
  }
}

async function createCostcoReviewSession(body) {
  const itemNumber = sanitize(body.itemNumber);
  const itemName = sanitize(body.itemName);
  const query = sanitize(body.query || [itemNumber, itemName].filter(Boolean).join(' '));

  if (query.length < 2) {
    throw new Error('A Costco review query or item number is required.');
  }

  const createResult = await runKernel([
    'browsers',
    'create',
    '-o',
    'json',
    '-s',
    '-t',
    '180',
  ]);

  const browser = safeJsonParse(createResult.stdout);
  if (!browser?.session_id) {
    throw new Error('Kernel did not return a browser session.');
  }

  const searchUrl = buildCostcoSearchUrl({ itemNumber, itemName, query });
  const code = `
    await page.goto(${JSON.stringify(searchUrl)}, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    return {
      url: page.url(),
      title: await page.title()
    };
  `;

  let executionResult = null;
  try {
    const executeResult = await runKernel([
      'browsers',
      'playwright',
      'execute',
      browser.session_id,
      code,
    ]);
    executionResult = safeJsonParse(executeResult.stdout) || { output: executeResult.stdout };
  } catch (error) {
    executionResult = { error: error.message };
  }

  return {
    sessionId: browser.session_id,
    liveViewUrl: browser.browser_live_view_url || null,
    cdpUrl: browser.cdp_ws_url || null,
    searchUrl,
    executionResult,
  };
}

async function deleteBrowserSession(sessionId) {
  await runKernel(['browsers', 'delete', sessionId]);
  return { success: true };
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {});
    return;
  }

  try {
    if (request.method === 'GET' && requestUrl.pathname === '/api/kernel/status') {
      sendJson(response, 200, await getKernelStatus());
      return;
    }

    if (request.method === 'GET' && requestUrl.pathname === '/api/kernel/product-image') {
      const query = sanitize(requestUrl.searchParams.get('q'));
      const retailer = sanitize(requestUrl.searchParams.get('retailer')) || 'all';

      if (query.length < 2) {
        sendJson(response, 400, { error: 'Query too short' });
        return;
      }

      const url = await searchProductImage(query, retailer);
      sendJson(response, 200, { image_url: url });
      return;
    }

    if (request.method === 'POST' && requestUrl.pathname === '/api/kernel/costco-review') {
      const body = await readJsonBody(request);
      sendJson(response, 200, await createCostcoReviewSession(body));
      return;
    }

    if (request.method === 'DELETE' && requestUrl.pathname.startsWith('/api/kernel/browser-sessions/')) {
      const sessionId = sanitize(requestUrl.pathname.split('/').pop());
      if (!sessionId) {
        sendJson(response, 400, { error: 'Missing session id' });
        return;
      }

      sendJson(response, 200, await deleteBrowserSession(sessionId));
      return;
    }

    sendJson(response, 404, { error: 'Not found' });
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : 'Unknown server error',
    });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Kernel bridge listening on http://127.0.0.1:${PORT}`);
});
