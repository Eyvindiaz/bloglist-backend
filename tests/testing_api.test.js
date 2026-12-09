const { test, describe, after, beforeEach } = require('node:test')
const assert = require('node:assert')
require('./db_guard')

const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const Blog = require('../models/blog')
const User = require('../models/user')
const helper = require('./test_helper')

const api = supertest(app)

describe('testing reset endpoint', () => {
  beforeEach(async () => {
    await Blog.deleteMany({})
    await User.deleteMany({})
    await helper.createUser('root', 'Superuser', 'sekret')
    await Blog.insertMany(helper.initialBlogs)
  })

  test('deletes all blogs and users', async () => {
    await api
      .post('/api/testing/reset')
      .expect(204)

    assert.strictEqual((await helper.blogsInDb()).length, 0)
    assert.strictEqual((await helper.usersInDb()).length, 0)
  })
})

after(async () => {
  await mongoose.connection.close()
})
