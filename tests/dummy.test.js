const { test, describe } = require('node:test')
const assert = require('node:assert')
const listHelper = require('../utils/list_helper')
const { blogs } = require('./test_data')

describe('dummy', () => {
  test('returns one for an empty list', () => {
    assert.strictEqual(listHelper.dummy([]), 1)
  })

  test('returns one for a list of blogs', () => {
    assert.strictEqual(listHelper.dummy(blogs), 1)
  })
})
