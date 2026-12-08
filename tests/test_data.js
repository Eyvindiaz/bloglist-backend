const listWithOneBlog = [
  {
    title: 'Go To Statement Considered Harmful',
    author: 'Edsger W. Dijkstra',
    url: 'https://homepages.cwi.nl/~storm/teaching/reader/Dijkstra68.pdf',
    likes: 5,
  },
]

// Total de likes: 36. Más likes: "Canonical string reduction" (12).
// Más blogs: Robert C. Martin (3). Más likes por autor: Edsger W. Dijkstra (17).
const blogs = [
  {
    title: 'React patterns',
    author: 'Michael Chan',
    url: 'https://reactpatterns.com/',
    likes: 7,
  },
  {
    title: 'Go To Statement Considered Harmful',
    author: 'Edsger W. Dijkstra',
    url: 'https://homepages.cwi.nl/~storm/teaching/reader/Dijkstra68.pdf',
    likes: 5,
  },
  {
    title: 'Canonical string reduction',
    author: 'Edsger W. Dijkstra',
    url: 'https://www.cs.utexas.edu/~EWD/transcriptions/EWD08xx/EWD808.html',
    likes: 12,
  },
  {
    title: 'First class tests',
    author: 'Robert C. Martin',
    url: 'http://blog.cleancoder.com/uncle-bob/2017/05/05/TestDefinitions.htmll',
    likes: 10,
  },
  {
    title: 'TDD harms architecture',
    author: 'Robert C. Martin',
    url: 'http://blog.cleancoder.com/uncle-bob/2017/03/03/TDD-Harms-Architecture.html',
    likes: 0,
  },
  {
    title: 'Type wars',
    author: 'Robert C. Martin',
    url: 'http://blog.cleancoder.com/uncle-bob/2016/05/01/TypeWars.html',
    likes: 2,
  },
]

// Empate: dos blogs con 8 likes; Ana y Beto tienen 2 blogs y 10 likes cada uno.
const tiedBlogs = [
  { title: 'Blog A1', author: 'Ana', url: 'https://example.com/a1', likes: 8 },
  { title: 'Blog A2', author: 'Ana', url: 'https://example.com/a2', likes: 2 },
  { title: 'Blog B1', author: 'Beto', url: 'https://example.com/b1', likes: 8 },
  { title: 'Blog B2', author: 'Beto', url: 'https://example.com/b2', likes: 2 },
]

module.exports = { listWithOneBlog, blogs, tiedBlogs }
