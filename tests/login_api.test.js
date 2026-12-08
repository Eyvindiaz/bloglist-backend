const { test, describe, after, beforeEach } = require('node:test')
const assert = require('node:assert')
require('./db_guard')

const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const config = require('../utils/config')
const User = require('../models/user')
const helper = require('./test_helper')

const api = supertest(app)

describe('login', () => {
  beforeEach(async () => {
    await User.deleteMany({})
    await helper.createUser('root', 'Superuser', 'sekret')
  })

  test('succeeds with correct credentials and returns a token', async () => {
    const response = await api
      .post('/api/login')
      .send({ username: 'root', password: 'sekret' })
      .expect(200)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.username, 'root')
    assert.strictEqual(response.body.name, 'Superuser')

    const decodedToken = jwt.verify(response.body.token, config.SECRET)
    assert.strictEqual(decodedToken.username, 'root')
    assert.ok(decodedToken.id)
    assert.strictEqual(decodedToken.exp - decodedToken.iat, 60 * 60)
  })

  test('fails with status 401 if the password is wrong', async () => {
    const response = await api
      .post('/api/login')
      .send({ username: 'root', password: 'wrong' })
      .expect(401)

    assert.strictEqual(response.body.error, 'invalid username or password')
    assert.strictEqual(response.body.token, undefined)
  })

  test('fails with status 401 if the user does not exist', async () => {
    const response = await api
      .post('/api/login')
      .send({ username: 'nobody', password: 'sekret' })
      .expect(401)

    assert.strictEqual(response.body.error, 'invalid username or password')
  })

  test('fails with status 401 if the password is missing', async () => {
    await api
      .post('/api/login')
      .send({ username: 'root' })
      .expect(401)
  })
})

after(async () => {
  await mongoose.connection.close()
})
