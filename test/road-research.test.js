'use strict';

const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const test = require('node:test');
const handleRequest = require('../server.js');

async function requestRoadResearch(name) {
  const request = Readable.from([Buffer.from(JSON.stringify({ name }))]);
  request.method = 'POST';
  request.url = '/api/ai/road-research';
  request.headers = { host: 'localhost' };

  let statusCode = 200;
  let responseBody = '';
  const response = {
    writeHead(status) {
      statusCode = status;
      return this;
    },
    end(body) {
      responseBody = body == null ? '' : String(body);
    }
  };

  await handleRequest(request, response);
  return { statusCode, body: JSON.parse(responseBody) };
}

test('road research uses Groq browser search and returns only sourced measurements', async t => {
  const originalFetch = global.fetch;
  const originalGroqKey = process.env.GROQ_API_KEY;
  const originalBraveKey = process.env.BRAVE_SEARCH_API_KEY;
  t.after(() => {
    global.fetch = originalFetch;
    if (originalGroqKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalGroqKey;
    if (originalBraveKey === undefined) delete process.env.BRAVE_SEARCH_API_KEY;
    else process.env.BRAVE_SEARCH_API_KEY = originalBraveKey;
  });

  process.env.GROQ_API_KEY = 'test-key';
  delete process.env.BRAVE_SEARCH_API_KEY;
  let sentPayload;
  global.fetch = async (url, options) => {
    assert.equal(String(url), 'https://api.groq.com/openai/v1/chat/completions');
    sentPayload = JSON.parse(options.body);
    return new Response(JSON.stringify({
      choices: [{
        message: {
          content: 'Kết quả tra cứu chính thức:\nChiều rộng mặt đường: Chưa tìm thấy.\nChiều cao tĩnh không: 4,5 m [1]\nNguồn [1]: https://drvn.gov.vn/du-lieu-thu-nghiem'
        }
      }]
    }), { status: 200 });
  };

  const result = await requestRoadResearch('Đường thử nghiệm chính thức');

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.answer, 'Chiều cao tĩnh không: 4,5 m [1]');
  assert.deepEqual(result.body.sources.map(source => source.url), [
    'https://drvn.gov.vn/du-lieu-thu-nghiem'
  ]);
  assert.equal(sentPayload.model, 'openai/gpt-oss-20b');
  assert.equal(sentPayload.tool_choice, 'required');
  assert.deepEqual(sentPayload.tools, [{ type: 'browser_search' }]);
});

test('road research withholds dimensions when no official source link is returned', async t => {
  const originalFetch = global.fetch;
  const originalGroqKey = process.env.GROQ_API_KEY;
  t.after(() => {
    global.fetch = originalFetch;
    if (originalGroqKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalGroqKey;
  });

  process.env.GROQ_API_KEY = 'test-key';
  global.fetch = async () => new Response(JSON.stringify({
    choices: [{
      message: { content: 'Chiều rộng mặt đường: 8 m. Chiều cao tĩnh không: 4,5 m.' }
    }]
  }), { status: 200 });

  const result = await requestRoadResearch('Đường thử nghiệm không nguồn');

  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.sources, []);
  assert.equal(result.body.answer, 'Dữ liệu chưa được cập nhật trên hệ thống quốc gia.');
  assert.doesNotMatch(result.body.answer, /4,5 m|8 m/);
});

test('road research reports missing national data when official pages contain no measurements', async t => {
  const originalFetch = global.fetch;
  const originalGroqKey = process.env.GROQ_API_KEY;
  t.after(() => {
    global.fetch = originalFetch;
    if (originalGroqKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalGroqKey;
  });

  process.env.GROQ_API_KEY = 'test-key';
  global.fetch = async () => new Response(JSON.stringify({
    choices: [{
      message: { content: 'Không tìm thấy thông số cho đường này.\nNguồn: https://drvn.gov.vn/' }
    }]
  }), { status: 200 });

  const result = await requestRoadResearch('Đường thử nghiệm chưa cập nhật');

  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.sources, []);
  assert.equal(result.body.answer, 'Dữ liệu chưa được cập nhật trên hệ thống quốc gia.');
});
