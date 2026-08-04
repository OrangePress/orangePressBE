require('dotenv').config()
const express = require('express')
const connectDB = require('./src/config/db.js')
const cors = require('cors')

const app = express()
connectDB()

app.use(cors())
app.use(express.json())

app.use('/api/auth', require('./src/routes/auth.routes'))
app.use('/api/admin', require('./src/routes/admin.routes'))
app.use('/api/packages', require('./src/routes/package.routes'))
app.use('/api/author', require('./src/routes/author.routes'))
app.use('/api/reviewer', require('./src/routes/reviewer.routes'))
app.use('/api/public', require('./src/routes/public.routes'))


app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`)
})
