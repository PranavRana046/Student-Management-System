import 'dotenv/config'
import readline from 'node:readline/promises'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import Student from '../server/models/Student.js'

function ask(question) {
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout })
  return prompt.question(question).finally(() => prompt.close())
}

function askHidden(question) {
  const input = process.stdin
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in an interactive terminal to enter the password securely.'))
  }

  return new Promise((resolve, reject) => {
    let value = ''
    const finish = (error) => {
      input.removeListener('data', onData)
      input.setRawMode(false)
      input.pause()
      process.stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }
    const onData = (key) => {
      if (key === '\u0003') return finish(new Error('Password entry cancelled.'))
      if (key === '\r' || key === '\n') return finish()
      if (key === '\u007f' || key === '\b') {
        value = value.slice(0, -1)
        process.stdout.write('\b \b')
        return
      }
      if (key >= ' ') {
        value += key
        process.stdout.write('*')
      }
    }

    process.stdout.write(question)
    input.setEncoding('utf8')
    input.setRawMode(true)
    input.resume()
    input.on('data', onData)
  })
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required. Copy .env.example to .env and configure MongoDB.')
  }

  const fullName = (await ask('Student full name: ')).trim()
  const enrollmentId = (await ask('Enrollment ID: ')).trim()
  const email = (await ask('Student email: ')).trim().toLowerCase()
  const password = await askHidden('Initial password (at least 12 characters): ')
  const confirmation = await askHidden('Confirm password: ')

  if (!fullName || !enrollmentId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a name, enrollment ID, and valid email address.')
  }
  if (password.length < 12) throw new Error('Use an initial password with at least 12 characters.')
  if (password !== confirmation) throw new Error('Passwords do not match.')

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DATABASE || 'student_portal',
  })

  const passwordHash = await bcrypt.hash(password, 12)
  const student = await Student.create({ fullName, enrollmentId, email, passwordHash })
  console.log(`Created student ${student.enrollmentId} (${student.email}).`)
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  })
