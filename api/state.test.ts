import assert from 'node:assert/strict';
import test from 'node:test';
import { handlePublicStateRequest, PUBLIC_STATE } from './state.ts';

function invoke(method: string) {
  const headers: Record<string, string> = {};
  let body: string | undefined;
  const response = {
    statusCode: 0,
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    end(value?: string) {
      body = value;
    },
  };
  handlePublicStateRequest({ method }, response);
  return { headers, body, statusCode: response.statusCode };
}

test('public state serves catalog only, without booking or personal data', () => {
  const response = invoke('GET');
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers.Allow, 'GET, HEAD');
  assert.ok(response.body);
  const payload = JSON.parse(response.body);
  assert.deepEqual(payload.capabilities, {
    catalog: true,
    liveAvailability: false,
    bookingSubmission: false,
    concierge: false,
    administration: false,
    persistence: false,
  });
  assert.equal('bookings' in payload, false);
  assert.equal('clientEmail' in payload, false);
  assert.equal('clientPhone' in payload, false);
  assert.deepEqual(payload.vessels, PUBLIC_STATE.vessels);
});

test('public state supports HEAD without a body', () => {
  const response = invoke('HEAD');
  assert.equal(response.statusCode, 200);
  assert.equal(response.body, undefined);
});

test('public state rejects other methods', () => {
  const response = invoke('POST');
  assert.equal(response.statusCode, 405);
  assert.deepEqual(JSON.parse(response.body ?? ''), { error: 'Method not allowed' });
});
