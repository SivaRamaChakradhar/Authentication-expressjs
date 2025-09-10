const express = require('express')
const bcrypt = require('bcrypt')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'userData.db')

let db = null
const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is running at http://localhost:3000')
    })
  } catch (e) {
    console.log(`Error: ${e.Message()}`)
    process.exit(1)
  }
}
initializeDBAndServer()

app.post('/register', async (request, response) => {
  const {username, name, password, gender, location} = request.body
  if (password.length < 5) {
    response.status(400).send('Password is too short')
    return
  }
  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(selectUserQuery)
  if (dbUser === undefined) {
    const hashedPassword = await bcrypt.hash(password, 10)
    const createUserQuery = `
      INSERT INTO user(username, name, password, gender, location) 
      VALUES('${username}', '${name}', '${hashedPassword}', '${gender}', '${location}')
    `
    await db.run(createUserQuery)
    response.status(200)
    response.send('User created successfully')
  } else {
    response.status(400)
    response.send('User already exists')
  }
})

app.post('/login', async (request, response) => {
  const {username, password} = request.body
  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(selectUserQuery)
  if (dbUser === undefined) {
    response.status(400)
    response.send('Invalid user')
  } else {
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if (isPasswordMatched === true) {
      response.status(200)
      response.send('Login success!')
    } else {
      response.status(400)
      response.send('Invalid password')
    }
  }
})

app.put('/change-password', async (request, response) => {
  const {username, oldPassword, newPassword} = request.body
  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}';`
  const hashedPassword = await bcrypt.hash(newPassword, 10)
  const dbUser = await db.get(selectUserQuery)
  const isPasswordMatched = await bcrypt.compare(oldPassword, dbUser.password)
  if (!isPasswordMatched) {
    response.status(400)
    response.send('Invalid current password')
  } else if (newPassword.length <= 5) {
    response.status(400)
    response.send('Password is too short')
  } else {
    const updateQuery = `
      UPDATE
        user
      SET
        password = '${hashedPassword}'
      WHERE username = '${username}';
    `
    await db.run(updateQuery)
    response.status(200)
    response.send('Password updated')
  }
})

module.exports = app
