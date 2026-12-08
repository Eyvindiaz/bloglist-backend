const { test, describe, after, beforeEach } = require('node:test')
const assert = require('node:assert')
require('./db_guard')

const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const User = require('../models/user')
const helper = require('./test_helper')

const api = supertest(app)

describe('when there is initially one user in db', () => {
  let token

  beforeEach(async () => {
    await User.deleteMany({})
    // asegura que el índice único de username exista antes de probar duplicados
    await User.init()
    await helper.createUser('root', 'Superuser', 'sekret')
    token = await helper.loginAndGetToken(api, 'root', 'sekret')
  })

  test('creation succeeds with a fresh username', async () => {
    const usersAtStart = await helper.usersInDb()

    const newUser = {
      username: 'mluukkai',
      name: 'Matti Luukkainen',
      password: 'salainen',
    }

    const response = await api
      .post('/api/users')
      .send(newUser)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.passwordHash, undefined)
    assert.strictEqual(response.body.password, undefined)

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length + 1)

    const usernames = usersAtEnd.map(u => u.username)
    assert.ok(usernames.includes(newUser.username))
  })

  test('users are listed without the password hash', async () => {
    const response = await api
      .get('/api/users')
      .expect(200)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.length, 1)
    assert.strictEqual(response.body[0].username, 'root')
    assert.strictEqual(response.body[0].passwordHash, undefined)
    assert.deepStrictEqual(response.body[0].blogs, [])
  })

  test('users are listed with their blogs', async () => {
    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'React patterns', author: 'Michael Chan', url: 'https://reactpatterns.com/', likes: 7 })
      .expect(201)

    const response = await api.get('/api/users')
    const blog = response.body[0].blogs[0]

    assert.strictEqual(blog.title, 'React patterns')
    assert.strictEqual(blog.author, 'Michael Chan')
    assert.strictEqual(blog.url, 'https://reactpatterns.com/')
    assert.ok(blog.id)
    assert.strictEqual(blog.likes, undefined)
  })

  test('creation fails with status 400 if username is already taken', async () => {
    const usersAtStart = await helper.usersInDb()

    const response = await api
      .post('/api/users')
      .send({ username: 'root', name: 'Another', password: 'salainen' })
      .expect(400)
      .expect('Content-Type', /application\/json/)

    assert.ok(response.body.error.includes('expected `username` to be unique'))

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with status 400 if username is missing', async () => {
    const usersAtStart = await helper.usersInDb()

    const response = await api
      .post('/api/users')
      .send({ name: 'No Username', password: 'salainen' })
      .expect(400)

    assert.ok(response.body.error.includes('username'))

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with status 400 if username is too short', async () => {
    const usersAtStart = await helper.usersInDb()

    const response = await api
      .post('/api/users')
      .send({ username: 'ab', name: 'Short', password: 'salainen' })
      .expect(400)

    assert.ok(response.body.error.includes('shorter than the minimum allowed length'))

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with status 400 if password is missing', async () => {
    const usersAtStart = await helper.usersInDb()

    const response = await api
      .post('/api/users')
      .send({ username: 'nopassword', name: 'No Password' })
      .expect(400)

    assert.strictEqual(response.body.error, 'password is required')

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })

  test('creation fails with status 400 if password is too short', async () => {
    const usersAtStart = await helper.usersInDb()

    const response = await api
      .post('/api/users')
      .send({ username: 'shortpass', name: 'Short Password', password: 'ab' })
      .expect(400)

    assert.strictEqual(response.body.error, 'password must be at least 3 characters long')

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length)
  })
})

after(async () => {
  await mongoose.connection.close()
})
