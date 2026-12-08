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

let rootUser
let token

beforeEach(async () => {
  await Blog.deleteMany({})
  await User.deleteMany({})

  // Los blogs iniciales pertenecen al usuario root
  rootUser = await helper.createUser('root', 'Superuser', 'sekret')
  const blogs = await Blog.insertMany(
    helper.initialBlogs.map(blog => ({ ...blog, user: rootUser._id }))
  )
  rootUser.blogs = blogs.map(blog => blog._id)
  await rootUser.save()

  token = await helper.loginAndGetToken(api, 'root', 'sekret')
})

describe('when there are some blogs saved', () => {
  test('blogs are returned as json without a token', async () => {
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

  test('blogs show the username and name of their creator', async () => {
    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Type wars', author: 'Robert C. Martin', url: 'http://blog.cleancoder.com/uncle-bob/2016/05/01/TypeWars.html' })
      .expect(201)

    const response = await api.get('/api/blogs')
    const blog = response.body.find(b => b.title === 'Type wars')

    assert.deepStrictEqual(blog.user, { username: 'root', name: 'Superuser', id: rootUser.id })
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
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)
      .expect('Content-Type', /application\/json/)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length + 1)

    const { id, user, ...savedFields } = response.body
    assert.ok(id)
    assert.deepStrictEqual(savedFields, newBlog)
    assert.strictEqual(user, rootUser.id)

    const usersAtEnd = await helper.usersInDb()
    const creator = usersAtEnd.find(u => u.id === rootUser.id)
    assert.ok(creator.blogs.map(b => b.toString()).includes(id))

    const titles = blogsAtEnd.map(blog => blog.title)
    assert.ok(titles.includes('First class tests'))
  })

  test('without likes defaults likes to 0', async () => {
    const newBlog = {
      title: 'TDD harms architecture',
      author: 'Robert C. Martin',
      url: 'http://blog.cleancoder.com/uncle-bob/2017/03/03/TDD-Harms-Architecture.html',
    }

    const response = await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(201)

    assert.strictEqual(response.body.likes, 0)

    const blogsAtEnd = await helper.blogsInDb()
    const savedBlog = blogsAtEnd.find(blog => blog.id === response.body.id)
    assert.strictEqual(savedBlog.likes, 0)
  })

  test('fails with status 400 if title is missing', async () => {
    const newBlog = {
      author: 'Robert C. Martin',
      url: 'http://blog.cleancoder.com/uncle-bob/2016/05/01/TypeWars.html',
      likes: 2,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status 400 if url is missing', async () => {
    const newBlog = {
      title: 'Type wars',
      author: 'Robert C. Martin',
      likes: 2,
    }

    await api
      .post('/api/blogs')
      .set('Authorization', `Bearer ${token}`)
      .send(newBlog)
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })
})

describe('addition of a new blog without valid authentication', () => {
  const newBlog = {
    title: 'Type wars',
    author: 'Robert C. Martin',
    url: 'http://blog.cleancoder.com/uncle-bob/2016/05/01/TypeWars.html',
  }

  test('fails with status 401 if the token is missing', async () => {
    const response = await api
      .post('/api/blogs')
      .send(newBlog)
      .expect(401)

    assert.strictEqual(response.body.error, 'token missing')

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status 401 if the token is invalid', async () => {
    const response = await api
      .post('/api/blogs')
      .set('Authorization', 'Bearer not.a.valid.token')
      .send(newBlog)
      .expect(401)

    assert.strictEqual(response.body.error, 'token invalid')

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })
})

describe('deletion of a blog', () => {
  test('succeeds with status 204 if the creator deletes it', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToDelete = blogsAtStart[0]

    await api
      .delete(`/api/blogs/${blogToDelete.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length - 1)

    const ids = blogsAtEnd.map(blog => blog.id)
    assert.ok(!ids.includes(blogToDelete.id))

    const usersAtEnd = await helper.usersInDb()
    const creator = usersAtEnd.find(u => u.id === rootUser.id)
    assert.ok(!creator.blogs.map(b => b.toString()).includes(blogToDelete.id))
  })

  test('returns 204 if the blog does not exist', async () => {
    const validNonexistingId = await helper.nonExistingId()

    await api
      .delete(`/api/blogs/${validNonexistingId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status 400 if id is malformatted', async () => {
    await api
      .delete('/api/blogs/abc123')
      .set('Authorization', `Bearer ${token}`)
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status 401 if the token is missing', async () => {
    const blogsAtStart = await helper.blogsInDb()

    const response = await api
      .delete(`/api/blogs/${blogsAtStart[0].id}`)
      .expect(401)

    assert.strictEqual(response.body.error, 'token missing')

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status 401 if the user of the token no longer exists', async () => {
    const blogsAtStart = await helper.blogsInDb()
    await User.deleteMany({})

    const response = await api
      .delete(`/api/blogs/${blogsAtStart[0].id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(401)

    assert.strictEqual(response.body.error, 'user not found')

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('fails with status 403 if the user is not the creator', async () => {
    await helper.createUser('other', 'Other User', 'otherpass')
    const otherToken = await helper.loginAndGetToken(api, 'other', 'otherpass')
    const blogsAtStart = await helper.blogsInDb()

    const response = await api
      .delete(`/api/blogs/${blogsAtStart[0].id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403)

    assert.strictEqual(response.body.error, 'only the creator can delete a blog')

    const blogsAtEnd = await helper.blogsInDb()
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })
})

describe('update of a blog', () => {
  test('succeeds in updating the likes', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToUpdate = blogsAtStart[0]

    const response = await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send({ ...blogToUpdate, likes: blogToUpdate.likes + 1 })
      .expect(200)
      .expect('Content-Type', /application\/json/)

    assert.strictEqual(response.body.likes, blogToUpdate.likes + 1)

    const blogsAtEnd = await helper.blogsInDb()
    const updatedBlog = blogsAtEnd.find(blog => blog.id === blogToUpdate.id)
    assert.strictEqual(updatedBlog.likes, blogToUpdate.likes + 1)
    assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
  })

  test('succeeds in updating the other fields', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToUpdate = blogsAtStart[1]

    const changes = {
      title: 'A new title',
      author: 'A new author',
      url: 'https://example.com/new-url',
      likes: 99,
    }

    const response = await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send(changes)
      .expect(200)

    assert.deepStrictEqual(response.body, { ...changes, id: blogToUpdate.id, user: rootUser.id })
  })

  test('fails with status 404 if the blog does not exist', async () => {
    const validNonexistingId = await helper.nonExistingId()

    await api
      .put(`/api/blogs/${validNonexistingId}`)
      .send({ title: 'Whatever', url: 'https://example.com', likes: 1 })
      .expect(404)
  })

  test('fails with status 400 if id is malformatted', async () => {
    await api
      .put('/api/blogs/abc123')
      .send({ title: 'Whatever', url: 'https://example.com', likes: 1 })
      .expect(400)
  })

  test('fails with status 400 if data is invalid', async () => {
    const blogsAtStart = await helper.blogsInDb()
    const blogToUpdate = blogsAtStart[0]

    await api
      .put(`/api/blogs/${blogToUpdate.id}`)
      .send({ ...blogToUpdate, title: '' })
      .expect(400)

    const blogsAtEnd = await helper.blogsInDb()
    const unchangedBlog = blogsAtEnd.find(blog => blog.id === blogToUpdate.id)
    assert.strictEqual(unchangedBlog.title, blogToUpdate.title)
  })
})

after(async () => {
  await mongoose.connection.close()
})
