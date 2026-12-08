import { createRequire } from 'node:module';
import { Readable } from 'node:stream';

const require = createRequire(import.meta.url);
const handleRequest = require('../server.js');

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const headers = Object.fromEntries(request.headers.entries());
    const rewrittenPath = url.searchParams.get('__route');
    if (rewrittenPath !== null &&
        (!/^[a-zA-Z0-9._,;/-]+$/.test(rewrittenPath) ||
          rewrittenPath.split('/').includes('..'))) {
      return Response.json({ error: 'Invalid API route.' }, { status: 400 });
    }
    const body = request.method === 'GET' || request.method === 'HEAD'
      ? Buffer.alloc(0)
      : Buffer.from(await request.arrayBuffer());
    const nodeRequest = Readable.from(body.length ? [body] : []);
    const requestPath = rewrittenPath === null
      ? url.pathname
      : '/api/' + rewrittenPath.replace(/^\/+/, '');
    const query = new URLSearchParams(url.searchParams);
    query.delete('__route');
    const queryString = query.toString();
    nodeRequest.method = request.method;
    nodeRequest.url = requestPath + (queryString ? '?' + queryString : '');
    nodeRequest.headers = { ...headers, host: url.host };

    let statusCode = 200;
    let responseHeaders = {};
    let responseBody = Buffer.alloc(0);
    let completed = false;
    const nodeResponse = {
      headersSent: false,
      writeHead(status, headersToWrite) {
        statusCode = status;
        responseHeaders = { ...responseHeaders, ...headersToWrite };
        this.headersSent = true;
        return this;
      },
      end(value) {
        responseBody = value == null ? Buffer.alloc(0)
          : Buffer.isBuffer(value) ? value : Buffer.from(String(value));
        completed = true;
        return this;
      },
      destroy() {
        statusCode = 500;
        responseHeaders = {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        };
        responseBody = Buffer.from(JSON.stringify({ error: 'Internal server error.' }));
        completed = true;
        return this;
      }
    };

    await handleRequest(nodeRequest, nodeResponse);
    if (!completed) {
      return Response.json({ error: 'The API handler did not complete the response.' }, { status: 500 });
    }
    return new Response(responseBody, { status: statusCode, headers: responseHeaders });
  }
};
