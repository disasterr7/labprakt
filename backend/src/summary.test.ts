import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.js'
import { calculateMovieSummary, HttpError, parseSummaryBody } from './summary.js'

describe('calculateMovieSummary', () => {
  test('empty movie list returns zeroes', () => {
    assert.deepEqual(calculateMovieSummary([]), {
      total: 0,
      watched: 0,
      averageRating: 0,
    })
  })

  test('counts watched movies and rounds average rating to 1 decimal', () => {
    const result = calculateMovieSummary([
      { status: 'planned', rating: 8 },
      { status: 'watching', rating: 7.5 },
      { status: 'watched', rating: 9.5 },
    ])

    assert.deepEqual(result, {
      total: 3,
      watched: 1,
      averageRating: 8.3,
    })
  })

  test('handles boundary ratings 1 and 10 and all watched', () => {
    const result = calculateMovieSummary([
      { status: 'watched', rating: 1 },
      { status: 'watched', rating: 10 },
    ])

    assert.deepEqual(result, {
      total: 2,
      watched: 2,
      averageRating: 5.5,
    })
  })
})

describe('parseSummaryBody', () => {
  test('rejects non-object body and invalid rating', () => {
    assert.throws(
      () => parseSummaryBody(null),
      (err) => err instanceof HttpError && err.status === 400,
    )

    assert.throws(
      () => parseSummaryBody({ items: [{ status: 'watched', rating: 11 }] }),
      (err) => err instanceof HttpError && err.status === 400,
    )

    assert.throws(
      () => parseSummaryBody({ items: [{ status: 'unknown', rating: 8 }] }),
      (err) => err instanceof HttpError && err.status === 400,
    )
  })
})

describe('HTTP API', () => {
  let server: Server
  let baseUrl: string

  before(async () => {
    const app = createApp()
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo
        baseUrl = `http://127.0.0.1:${address.port}`
        resolve()
      })
    })
  })

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()))
    })
  })

  test('GET /api/health returns 200 ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { status: 'ok' })
  })

  test('POST /api/summary/movies returns 200 with summary data', async () => {
    const res = await fetch(`${baseUrl}/api/summary/movies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { status: 'watched', rating: 9 },
          { status: 'planned', rating: 8 },
        ],
      }),
    })
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), {
      data: { total: 2, watched: 1, averageRating: 8.5 },
    })
  })

  test('POST /api/summary/movies with invalid payload returns 400', async () => {
    const res = await fetch(`${baseUrl}/api/summary/movies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ status: 'watched', rating: 'bad' }] }),
    })
    assert.equal(res.status, 400)
    const body = (await res.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })

  test('POST /api/summary/movies with malformed JSON returns 400', async () => {
    const res = await fetch(`${baseUrl}/api/summary/movies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    })
    assert.equal(res.status, 400)
    const body = (await res.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'INVALID_JSON')
  })

  test('POST /api/summary/unknown returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/summary/unknown`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [] }),
    })
    assert.equal(res.status, 404)
    const body = (await res.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'NOT_FOUND')
  })

  test('GET /api/unknown returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/unknown`)
    assert.equal(res.status, 404)
    const body = (await res.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'NOT_FOUND')
  })
})
