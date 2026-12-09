const mongoose = require('mongoose')
const testingRouter = require('express').Router()
const Blog = require('../models/blog')
const User = require('../models/user')

// Vacía la base para las pruebas de extremo a extremo.
// Solo se monta con NODE_ENV=test, y además se niega a borrar si la base no es bloglisttest.
testingRouter.post('/reset', async (request, response) => {
  const dbName = mongoose.connection.name
  if (dbName !== 'bloglisttest') {
    return response.status(500).json({ error: `reset refused: connected database is ${dbName}, not bloglisttest` })
  }

  await Blog.deleteMany({})
  await User.deleteMany({})

  response.status(204).end()
})

module.exports = testingRouter
