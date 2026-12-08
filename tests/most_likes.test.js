const { test, describe } = require('node:test')
const assert = require('node:assert')
const listHelper = require('../utils/list_helper')
const { listWithOneBlog, blogs, tiedBlogs } = require('./test_data')

describe('most likes', () => {
  test('of empty list is null', () => {
    assert.strictEqual(listHelper.mostLikes([]), null)
  })

  test('when list has only one blog is that author with its likes', () => {
    assert.deepStrictEqual(listHelper.mostLikes(listWithOneBlog), {
      author: 'Edsger W. Dijkstra',
      likes: 5,
    })
  })

  test('of a bigger list is the author with most likes in total', () => {
    assert.deepStrictEqual(listHelper.mostLikes(blogs), {
      author: 'Edsger W. Dijkstra',
      likes: 17,
    })
  })

  test('when there is a tie is one of the top authors', () => {
    const result = listHelper.mostLikes(tiedBlogs)
    assert.ok(['Ana', 'Beto'].includes(result.author))
    assert.strictEqual(result.likes, 10)
  })
})
