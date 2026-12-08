const config = require('../utils/config')

// Seguro: las pruebas de la API borran colecciones, así que se detienen antes de
// conectarse si la base no es bloglisttest. Hay que requerirlo antes que app.js.
const dbName = config.MONGODB_URI && new URL(config.MONGODB_URI).pathname.slice(1)
if (dbName !== 'bloglisttest') {
  throw new Error(`las pruebas solo pueden usar la base bloglisttest, no ${dbName}`)
}
