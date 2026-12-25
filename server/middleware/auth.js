import 'dotenv/config'
import jwt from 'jsonwebtoken'
import Student from '../models/Student.js'

const sessionCookie = 'student_session'

export async function requireSession(req, res, next) {
  const token = req.cookies[sessionCookie]
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' })

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const student = await Student.findById(payload.sub)
    if (!student) return res.status(401).json({ error: 'Student account is unavailable.' })
    req.student = student
    return next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' })
    }
    return next(error)
  }
}

export function requireAdministrator(req, res, next) {
  if (!['admin', 'administrator'].includes(req.student.role)) {
    return res.status(403).json({ error: 'Administrator access is required.' })
  }
  return next()
}
