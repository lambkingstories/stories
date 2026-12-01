import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { ADMIN_AUTH, createApp, sampleBook } from './helpers.js'

let app: Awaited<ReturnType<typeof createApp>>
beforeEach(async () => {
  app = await createApp()
})

describe('books routes', () => {
  it('rejects unauthenticated POST with 401', async () => {
    const res = await request(app).post('/api/books').send(sampleBook())
    expect(res.status).toBe(401)
  })

  it('rejects invalid payload with per-field details', async () => {
    const res = await request(app)
      .post('/api/books')
      .set('Authorization', ADMIN_AUTH)
      .send({ ...sampleBook(), bookId: 'not-valid', previewImage: { de: '', en: '' } })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    const fields = res.body.error.details.map((d: { field: string }) => d.field)
    expect(fields).toContain('bookId')
    expect(fields).toContain('previewImage')
  })

  it('leaves books that are not published out of the list of the app, and keeps them for the AdminUI', async () => {
    await request(app).post('/api/books').set('Authorization', ADMIN_AUTH).send(sampleBook()).expect(201)
    await request(app)
      .post('/api/books')
      .set('Authorization', ADMIN_AUTH)
      .send(sampleBook({ bookId: 'fa-2-pear', isPublished: false }))
      .expect(201)

    const shown = async (query: string) => (await request(app).get(`/api/books${query}`).expect(200)).body.books.map((b: { bookId: string }) => b.bookId).sort()
    expect(await shown('')).toEqual(['fa-1-apple'])
    expect(await shown('?lean=1')).toEqual(['fa-1-apple'])
    expect(await shown('?all=true')).toEqual(['fa-1-apple', 'fa-2-pear'])
    // the AdminUI still opens it to edit it
    await request(app).get('/api/book/fa-2-pear').expect(200)

    // publishing it brings it back at once (the list cache is cleared on every change)
    await request(app).put('/api/book/fa-2-pear').set('Authorization', ADMIN_AUTH).send({ isPublished: true }).expect(200)
    expect(await shown('')).toEqual(['fa-1-apple', 'fa-2-pear'])
  })

  it('creates, fetches, lists (cached on 2nd call), updates, and deletes a book', async () => {
    const created = await request(app).post('/api/books').set('Authorization', ADMIN_AUTH).send(sampleBook())
    expect(created.status).toBe(201)
    expect(created.body.book.bookId).toBe('fa-1-apple')

    const list1 = await request(app).get('/api/books')
    expect(list1.status).toBe(200)
    expect(list1.headers['x-cache']).toBe('MISS')
    expect(list1.body.books).toHaveLength(1)

    const list2 = await request(app).get('/api/books')
    expect(list2.headers['x-cache']).toBe('HIT')

    const one = await request(app).get('/api/book/fa-1-apple')
    expect(one.status).toBe(200)
    expect(one.body.book.bookId).toBe('fa-1-apple')

    const updated = await request(app)
      .put('/api/book/fa-1-apple')
      .set('Authorization', ADMIN_AUTH)
      .send({ author: 'Updated Author' })
    expect(updated.status).toBe(200)
    expect(updated.body.book.author).toBe('Updated Author')

    // Cache should be invalidated after update
    const listAfterUpdate = await request(app).get('/api/books')
    expect(listAfterUpdate.headers['x-cache']).toBe('MISS')

    const del = await request(app).delete('/api/book/fa-1-apple').set('Authorization', ADMIN_AUTH)
    expect(del.status).toBe(204)

    const after = await request(app).get('/api/book/fa-1-apple')
    expect(after.status).toBe(404)
  })

  it('rejects duplicate bookId with 409', async () => {
    await request(app).post('/api/books').set('Authorization', ADMIN_AUTH).send(sampleBook())
    const dup = await request(app).post('/api/books').set('Authorization', ADMIN_AUTH).send(sampleBook())
    expect(dup.status).toBe(409)
    expect(dup.body.error.code).toBe('CONFLICT')
  })
})
