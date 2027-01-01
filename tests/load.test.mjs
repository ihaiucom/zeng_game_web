import { test } from 'node:test'
import assert from 'node:assert/strict'
import { download } from '../src/load.ts'

function response(headers = {}) {
  return new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1]))
        controller.enqueue(new Uint8Array([2, 3, 4]))
        controller.close()
      },
    }),
    { headers },
  )
}

test('counts streamed bytes, skips percentages without a reliable length', async (t) => {
  const headers = [{ 'content-length': '4' }, {}, { 'content-encoding': 'gzip', 'content-length': '3' }]
  t.mock.method(globalThis, 'fetch', async () => response(headers.shift()))
  for (const expected of [[null, 0, 0.25, 1], [null], [null]]) {
    const updates = []
    const data = await download('/art', (v) => updates.push(v))
    assert.deepEqual(updates, expected)
    assert.deepEqual([...new Uint8Array(await data.arrayBuffer())], [1, 2, 3, 4])
  }
})

test('rejects HTTP and truncated downloads, bypasses cached errors on retry', async (t) => {
  const replies = [new Response(null, { status: 503 }), response({ 'content-length': '8' }), response()]
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => replies.shift())
  await assert.rejects(
    download('/art', () => {}),
    /503/,
  )
  await assert.rejects(
    download('/art', () => {}),
    /Incomplete/,
  )
  const data = await download('/art', () => {}, undefined, true)
  assert.equal(data.size, 4)
  assert.equal(fetchMock.mock.calls[2].arguments[1].cache, 'reload')
})

test('stalled loads time out and leaving a game cancels the network request', async (t) => {
  t.mock.method(
    globalThis,
    'fetch',
    async (_, options) =>
      new Promise((_, reject) => {
        const { signal } = options
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      }),
  )
  await assert.rejects(
    download('/art', () => {}, undefined, false, 10),
    { name: 'AbortError' },
  )
  const nav = new AbortController()
  const pending = download('/art', () => {}, nav.signal)
  nav.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})
