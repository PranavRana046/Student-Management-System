import 'dotenv/config'
import dns from 'node:dns'

dns.setServers(['8.8.8.8', '1.1.1.1'])
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import cookieParser from 'cookie-parser'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { connectToDatabase } from './database.js'
import Faculty from './models/Faculty.js'
import Student from './models/Student.js'
import Subject from './models/Subject.js'
import { requireAdministrator, requireSession } from './middleware/auth.js'
import attendanceRoutes from './routes/attendance.js'
import departmentRoutes from './routes/departments.js'
import feeRoutes from './routes/fees.js'
import resultRoutes from './routes/results.js'
import subjectRoutes from './routes/subjects.js'
import timetableRoutes from './routes/timetable.js'

const app = express()
const port = Number(process.env.PORT || 3001)
const jwtSecret = process.env.JWT_SECRET
const isProduction = process.env.NODE_ENV === 'production'
const sessionCookie = 'student_session'
const dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(dirname, '..')

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required. Copy .env.example to .env and configure MongoDB.')
}

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET is required and must contain at least 32 characters.')
}

app.disable('x-powered-by')
app.use(helmet())
app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())
app.use('/api/attendance', attendanceRoutes)
app.use('/api/results', resultRoutes)
app.use('/api/fees', feeRoutes)
app.use('/api/timetable', timetableRoutes)
app.use('/api/subjects', subjectRoutes)
app.use('/api/departments', departmentRoutes)

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: 'Too many sign-in attempts. Please try again later.' }),
})

function studentDetails(student) {
  return {
    enrollmentId: student.enrollmentId,
    email: student.email,
    fullName: student.fullName,
    role: student.role || 'student',
    departmentId: student.departmentId?.toString() || null,
    semester: student.semester ?? null,
    division: student.division || 'A',
  };
}

app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const { identifier, password, remember } = req.body ?? {}
    if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier.trim() || !password) {
      return res.status(400).json({ error: 'Enter your enrollment ID or email and password.' })
    }

    const normalizedIdentifier = identifier.trim()
    const student = await Student.findOne({
      $or: [
        { enrollmentId: normalizedIdentifier },
        { email: normalizedIdentifier.toLowerCase() },
      ],
    }).select('+passwordHash')

    if (!student || !(await bcrypt.compare(password, student.passwordHash))) {
      return res.status(401).json({ error: 'Invalid enrollment ID/email or password.' })
    }

    const persistent = remember === true
    const expiresIn = persistent ? '30d' : '8h'
    const maxAge = persistent ? 30 * 24 * 60 * 60 * 1000 : 8 * 60 * 60 * 1000
    const token = jwt.sign({}, jwtSecret, { subject: student.id, expiresIn })

    res.cookie(sessionCookie, token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge,
      path: '/',
    })
    return res.json({ student: studentDetails(student) })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/auth/session', async (req, res, next) => {
  try {
    const token = req.cookies[sessionCookie]
    if (!token) return res.status(401).json({ error: 'Not signed in.' })

    let payload
    try {
      payload = jwt.verify(token, jwtSecret)
    } catch {
      res.clearCookie(sessionCookie, { httpOnly: true, secure: isProduction, sameSite: 'strict', path: '/' })
      return res.status(401).json({ error: 'Session expired. Please sign in again.' })
    }

    const student = await Student.findById(payload.sub)
    if (!student) {
      res.clearCookie(sessionCookie, { httpOnly: true, secure: isProduction, sameSite: 'strict', path: '/' })
      return res.status(401).json({ error: 'Student account is unavailable.' })
    }

    return res.json({ student: studentDetails(student) })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(sessionCookie, { httpOnly: true, secure: isProduction, sameSite: 'strict', path: '/' })
  return res.status(204).end()
})

app.get('/api/faculties', requireSession, requireAdministrator, async (_req, res, next) => {
  try {
    const faculties = await Faculty.find().sort({ facultyName: 1 }).select('facultyName email departmentId designation')
    return res.json({
      faculties: faculties.map((faculty) => ({
        id: faculty.id,
        facultyName: faculty.facultyName,
        email: faculty.email,
        departmentId: faculty.departmentId.toString(),
        designation: faculty.designation,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/students/me/subjects/:subjectId', requireSession, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.subjectId)) return res.status(400).json({ error: 'Invalid subject ID.' })
    const subject = await Subject.findById(req.params.subjectId)
    if (!subject) return res.status(404).json({ error: 'Subject not found.' })
    if (
      !req.student.departmentId
      || !req.student.semester
      || subject.departmentId.toString() !== req.student.departmentId.toString()
      || subject.semester !== req.student.semester
    ) {
      return res.status(403).json({ error: 'This subject is not available for your department and semester.' })
    }

    const alreadyEnrolled = req.student.enrolledSubjects.some((id) => id.equals(subject._id))
    const updatedStudent = await Student.findByIdAndUpdate(
      req.student._id,
      { $addToSet: { enrolledSubjects: subject._id } },
      { new: true, runValidators: true },
    )
    return res.json({ enrolled: true, alreadyEnrolled, enrolledSubjects: updatedStudent.enrolledSubjects })
  } catch (error) {
    return next(error)
  }
})

app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }))

if (isProduction) {
  app.use(express.static(path.join(projectRoot, 'dist')))
  app.get(/.*/, (_req, res) => res.sendFile(path.join(projectRoot, 'dist', 'index.html')))
}

app.use((error, _req, res, _next) => {
  console.error(error)
  if (res.headersSent) return
  return res.status(500).json({ error: 'The server could not complete the request.' })
})

await connectToDatabase()
console.log(`MongoDB connected to database "${mongoose.connection.name}" and collection "${Student.collection.collectionName}".`)

app.listen(port, () => {
  console.log(`Student Portal API listening on http://localhost:${port}`)
})
