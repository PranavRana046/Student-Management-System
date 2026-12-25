import express from 'express'
import mongoose from 'mongoose'
import Result from '../models/Result.js'
import Student from '../models/Student.js'
import Subject from '../models/Subject.js'
import { requireAdministrator, requireSession } from '../middleware/auth.js'

const router = express.Router()
const examTypes = ['Internal', 'External', 'Final']

function isValidId(value) {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
}

function serializeResult(result) {
  const student = result.studentId
  const subject = result.subjectId
  return {
    id: result._id.toString(),
    studentId: student?._id?.toString() || student?.toString() || '',
    student: student?.fullName || '',
    enrollment: student?.enrollmentId || '',
    subjectId: subject?._id?.toString() || subject?.toString() || '',
    subject: subject?.subjectName || '',
    code: subject?.subjectCode || '',
    departmentId: result.departmentId?.toString() || '',
    semester: `Semester ${result.semester}`,
    semesterNumber: result.semester,
    examType: result.examType,
    academicYear: result.academicYear,
    internalMarks: result.internalMarks,
    externalMarks: result.externalMarks,
    totalMarks: result.totalMarks,
    maximumMarks: result.maximumMarks,
    internal: result.internalMarks,
    external: result.externalMarks,
    total: result.totalMarks,
    max: result.maximumMarks,
    grade: result.grade,
    resultStatus: result.resultStatus,
    status: result.resultStatus,
    isSampleData: result.isSampleData,
  }
}

function gradeFor(percentage) {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B'
  if (percentage >= 60) return 'C'
  if (percentage >= 50) return 'D'
  if (percentage >= 40) return 'E'
  return 'F'
}

function parseMarks(body, current = null) {
  const internalMarks = Number(body.internalMarks ?? current?.internalMarks)
  const externalMarks = Number(body.externalMarks ?? current?.externalMarks)
  const maximumMarks = Number(body.maximumMarks ?? current?.maximumMarks)
  if (
    !Number.isFinite(internalMarks)
    || !Number.isFinite(externalMarks)
    || !Number.isFinite(maximumMarks)
    || internalMarks < 0
    || externalMarks < 0
    || maximumMarks <= 0
    || internalMarks + externalMarks > maximumMarks
  ) {
    return { error: 'Enter valid non-negative marks whose total does not exceed maximum marks.' }
  }
  const totalMarks = internalMarks + externalMarks
  const percentage = totalMarks / maximumMarks * 100
  return {
    value: {
      internalMarks,
      externalMarks,
      maximumMarks,
      totalMarks,
      grade: gradeFor(percentage),
      resultStatus: percentage >= 40 ? 'Pass' : 'Fail',
    },
  }
}

async function validateResultReferences(studentId, subjectId, res) {
  const [student, subject] = await Promise.all([
    Student.findById(studentId).select('_id departmentId semester'),
    Subject.findById(subjectId).select('_id departmentId semester'),
  ])
  if (!student) {
    res.status(404).json({ error: 'Student not found.' })
    return null
  }
  if (!subject) {
    res.status(404).json({ error: 'Subject not found.' })
    return null
  }
  if (
    !student.departmentId
    || !Number.isInteger(student.semester)
    || !subject.departmentId
    || !subject.departmentId.equals(student.departmentId)
    || subject.semester !== student.semester
  ) {
    res.status(400).json({ error: 'The subject must match the student department and semester.' })
    return null
  }
  return { student, subject }
}

function resultFilter(req, res) {
  const filter = {}
  const isAdministrator = ['admin', 'administrator'].includes(req.student.role)
  if (!isAdministrator) {
    filter.studentId = req.student._id
  } else {
    for (const field of ['studentId', 'subjectId', 'departmentId']) {
      if (!req.query[field]) continue
      if (!isValidId(req.query[field])) {
        res.status(400).json({ error: `Invalid ${field} filter.` })
        return null
      }
      filter[field] = new mongoose.Types.ObjectId(req.query[field])
    }
    if (req.query.semester) {
      const semester = Number(req.query.semester)
      if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
        res.status(400).json({ error: 'Semester must be a number from 1 to 12.' })
        return null
      }
      filter.semester = semester
    }
  }
  if (req.query.academicYear) filter.academicYear = String(req.query.academicYear)
  if (req.query.examType) {
    if (!examTypes.includes(req.query.examType)) {
      res.status(400).json({ error: 'Invalid exam type.' })
      return null
    }
    filter.examType = req.query.examType
  }
  return filter
}

router.get('/options', requireSession, requireAdministrator, async (_req, res, next) => {
  try {
    const [allStudents, subjects] = await Promise.all([
      Student.find().select('_id role fullName enrollmentId departmentId semester division'),
      Subject.find().sort({ subjectName: 1 }).select('_id subjectName subjectCode departmentId semester'),
    ])
    return res.json({
      students: allStudents
        .filter((student) => !['admin', 'administrator'].includes(student.role))
        .map((student) => ({
          id: student._id.toString(),
          fullName: student.fullName,
          enrollmentId: student.enrollmentId,
          departmentId: student.departmentId?.toString() || '',
          semester: student.semester ?? null,
          division: student.division || 'A',
        })),
      subjects: subjects.map((subject) => ({
        id: subject._id.toString(),
        subjectName: subject.subjectName,
        subjectCode: subject.subjectCode,
        departmentId: subject.departmentId.toString(),
        semester: subject.semester,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/', requireSession, async (req, res, next) => {
  try {
    const filter = resultFilter(req, res)
    if (!filter) return
    const results = await Result.find(filter)
      .sort({ semester: 1, subjectId: 1, examType: 1 })
      .populate('studentId', 'fullName enrollmentId')
      .populate('subjectId', 'subjectName subjectCode')
    return res.json({ results: results.map(serializeResult) })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const { studentId, subjectId, examType, academicYear } = req.body ?? {}
    if (!isValidId(studentId) || !isValidId(subjectId)) {
      return res.status(400).json({ error: 'Choose a valid student and subject.' })
    }
    if (!examTypes.includes(examType) || typeof academicYear !== 'string' || !academicYear.trim()) {
      return res.status(400).json({ error: 'Choose an exam type and academic year.' })
    }
    const marks = parseMarks(req.body ?? {})
    if (marks.error) return res.status(400).json({ error: marks.error })
    const references = await validateResultReferences(studentId, subjectId, res)
    if (!references) return

    const result = await Result.create({
      studentId: references.student._id,
      subjectId: references.subject._id,
      departmentId: references.student.departmentId,
      semester: references.student.semester,
      examType,
      academicYear: academicYear.trim(),
      ...marks.value,
    })
    await result.populate([
      { path: 'studentId', select: 'fullName enrollmentId' },
      { path: 'subjectId', select: 'subjectName subjectCode' },
    ])
    return res.status(201).json({ result: serializeResult(result) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A result already exists for this student, subject, exam type, and academic year.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

router.put('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid result ID.' })
    const result = await Result.findById(req.params.id)
    if (!result) return res.status(404).json({ error: 'Result not found.' })
    const studentId = req.body?.studentId || result.studentId.toString()
    const subjectId = req.body?.subjectId || result.subjectId.toString()
    const examType = req.body?.examType ?? result.examType
    const academicYear = req.body?.academicYear ?? result.academicYear
    if (!isValidId(studentId) || !isValidId(subjectId)) {
      return res.status(400).json({ error: 'Choose a valid student and subject.' })
    }
    if (!examTypes.includes(examType) || typeof academicYear !== 'string' || !academicYear.trim()) {
      return res.status(400).json({ error: 'Choose an exam type and academic year.' })
    }
    const marks = parseMarks(req.body ?? {}, result)
    if (marks.error) return res.status(400).json({ error: marks.error })
    const references = await validateResultReferences(studentId, subjectId, res)
    if (!references) return
    const duplicate = await Result.exists({
      _id: { $ne: result._id },
      studentId: references.student._id,
      subjectId: references.subject._id,
      examType,
      academicYear: academicYear.trim(),
    })
    if (duplicate) return res.status(409).json({ error: 'A result already exists for this student, subject, exam type, and academic year.' })

    Object.assign(result, {
      studentId: references.student._id,
      subjectId: references.subject._id,
      departmentId: references.student.departmentId,
      semester: references.student.semester,
      examType,
      academicYear: academicYear.trim(),
      ...marks.value,
    })
    await result.save()
    await result.populate([
      { path: 'studentId', select: 'fullName enrollmentId' },
      { path: 'subjectId', select: 'subjectName subjectCode' },
    ])
    return res.json({ result: serializeResult(result) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A result already exists for this student, subject, exam type, and academic year.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

export default router
