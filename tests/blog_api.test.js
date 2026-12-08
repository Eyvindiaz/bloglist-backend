const { test, describe, after, beforeEach } = require('node:test')
const assert = require('node:assert')
const config = require('../utils/config')

// Seguro: estas pruebas borran la colección, así que se detienen antes de
// conectarse si la base no es bloglisttest
const dbName = config.MONGODB_URI && new URL(config.MONGODB_URI).pathname.slice(1)
if (dbName !== 'bloglisttest') {
  throw new Error(`las pruebas solo pueden usar la base bloglisttest, no ${dbName}`)
}

const mongoose = require('mongoose')
const supertest = require('supertest')
const app = require('../app')
const Blog = require('../models/blog')
const helper = require('./test_helper')

const api = supertest(app)

beforeEach(async () => {
  await Blog.deleteMany({})
  await Blog.insertMany(helper.initialBlogs)
})

describe('when there are some blogs saved', () => {
  test('blogs are returned as json', async () => {
    await api
      .get('/api/blogs')
      .expect(200)
      .expect('Content-Type', /application\/json/)
  })

  test('all blogs are returned', async () => {
    const response = await api.get('/api/blogs')

    assert.strictEqual(response.body.length, helper.initialBlogs.length)
  })

  test('the unique identifier of the blogs is named id', async () => {
    const response = await api.get('/api/blogs')

    for (const blog of response.body) {
      assert.ok(blog.id)
      assert.strictEqual(blog._id, undefined)
      assert.strictEqual(blog.__v, undefined)
    }
  })
})

describe('addition of a new blog', () => {
  test('succeeds with valid data', async () => {
    const newBlog = {
      title: 'First class tests',
      author: 'Robert C. Martin',
      url: 'http://blog.cleancoder.com/uncle-bob/2017/05/05/TestDefinitions.htmll',
      likes: 10,
    }

    const response = await api
      .post('/api/blogs')
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length + 1)

    const { id, ...savedFields } = response.body
    assert.ok(id)
    assert.deepStrictEqual(savedFields, newBlog)

    const titles = blogsAtEnd.map(blog => blog.title)
    assert.ok(titles.includes('First class tests'))
  })
})

after(async () => {
  await mongoose.connection.close()
})
