import express from 'express'
import mongoose from 'mongoose'
import Department from '../models/Department.js'
import Faculty from '../models/Faculty.js'
import Student from '../models/Student.js'
import Subject from '../models/Subject.js'
import { requireAdministrator, requireSession } from '../middleware/auth.js'

const router = express.Router()

function serializeSubject(subject) {
  return {
    id: subject._id.toString(),
    name: subject.subjectName,
    code: subject.subjectCode,
    semester: `Semester ${subject.semester}`,
    department: subject.departmentName || subject.departmentId?.toString() || '',
    departmentName: subject.departmentName || '',
    departmentId: subject.departmentId?.toString() || '',
    faculty: subject.facultyName || 'Unassigned',
    facultyId: subject.facultyId?.toString() || '',
    credits: subject.credits,
    enrolled: subject.enrolledStudentCount || 0,
  }
}

async function aggregateSubjects(match = null) {
  const pipeline = []
  if (match) pipeline.push({ $match: match })
  pipeline.push(
    {
      $lookup: {
        from: Faculty.collection.collectionName,
        localField: 'facultyId',
        foreignField: '_id',
        as: 'faculty',
      },
    },
    {
      $lookup: {
        from: Department.collection.collectionName,
        localField: 'departmentId',
        foreignField: '_id',
        as: 'department',
      },
    },
    {
      $lookup: {
        from: Student.collection.collectionName,
        localField: '_id',
        foreignField: 'enrolledSubjects',
        pipeline: [{ $count: 'total' }],
        as: 'enrolledStudents',
      },
    },
    {
      $addFields: {
        facultyName: { $arrayElemAt: ['$faculty.facultyName', 0] },
        departmentName: { $arrayElemAt: ['$department.departmentName', 0] },
        enrolledStudentCount: { $ifNull: [{ $arrayElemAt: ['$enrolledStudents.total', 0] }, 0] },
      },
    },
    { $sort: { subjectName: 1 } },
    { $project: { faculty: 0, department: 0, enrolledStudents: 0, __v: 0 } },
  )
  return Subject.aggregate(pipeline)
}

function readSubjectInput(body) {
  const semester = Number(body?.semester)
  const credits = Number(body?.credits)
  const departmentId = String(body?.departmentId || '').trim()
  const facultyId = String(body?.facultyId || '').trim()

  if (
    typeof body?.subjectName !== 'string'
    || !body.subjectName.trim()
    || typeof body?.subjectCode !== 'string'
    || !body.subjectCode.trim()
    || !mongoose.isValidObjectId(departmentId)
    || !mongoose.isValidObjectId(facultyId)
    || !Number.isInteger(semester)
    || semester < 1
    || semester > 12
    || !Number.isInteger(credits)
    || credits < 1
    || credits > 30
  ) {
    return { error: 'Enter a subject name, subject code, valid department and faculty IDs, semester 1–12, and credits 1–30.' }
  }

  return {
    value: {
      subjectName: body.subjectName.trim(),
      subjectCode: body.subjectCode.trim().toUpperCase(),
      semester,
      departmentId,
      facultyId,
      credits,
    },
  }
}

async function validateSubjectReferences(subject, res) {
  const [department, faculty] = await Promise.all([
    Department.exists({ _id: subject.departmentId }),
    Faculty.findById(subject.facultyId).select('departmentId'),
  ])
  if (!department) {
    res.status(400).json({ error: 'Choose an existing department.' })
    return false
  }
  if (!faculty) {
    res.status(400).json({ error: 'Choose an existing faculty member.' })
    return false
  }
  if (faculty.departmentId.toString() !== subject.departmentId) {
    res.status(400).json({ error: 'The assigned faculty member must belong to the subject department.' })
    return false
  }
  return true
}

router.get('/', requireSession, async (req, res, next) => {
  try {
    const isAdministrator = ['admin', 'administrator'].includes(req.student.role)
    let match = null
    if (!isAdministrator) {
      if (!req.student.departmentId || !req.student.semester) return res.json({ subjects: [] })
      match = { departmentId: req.student.departmentId, semester: req.student.semester }
    }

    const subjects = await aggregateSubjects(match)
    return res.json({ subjects: subjects.map(serializeSubject) })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', requireSession, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid subject ID.' })
    const isAdministrator = ['admin', 'administrator'].includes(req.student.role)
    const match = { _id: new mongoose.Types.ObjectId(req.params.id) }
    if (!isAdministrator) {
      if (!req.student.departmentId || !req.student.semester) return res.status(404).json({ error: 'Subject not found.' })
      match.departmentId = req.student.departmentId
      match.semester = req.student.semester
    }
    const [subject] = await aggregateSubjects(match)
    if (!subject) return res.status(404).json({ error: 'Subject not found.' })
    return res.json({ subject: serializeSubject(subject) })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const parsed = readSubjectInput(req.body)
    if (parsed.error) return res.status(400).json({ error: parsed.error })
    if (!(await validateSubjectReferences(parsed.value, res))) return

    const subject = await Subject.create(parsed.value)
    const [savedSubject] = await aggregateSubjects({ _id: subject._id })
    return res.status(201).json({ subject: serializeSubject(savedSubject) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That subject code is already in use.' })
    return next(error)
  }
})

router.put('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid subject ID.' })
    const parsed = readSubjectInput(req.body)
    if (parsed.error) return res.status(400).json({ error: parsed.error })
    if (!(await validateSubjectReferences(parsed.value, res))) return

    const subject = await Subject.findByIdAndUpdate(req.params.id, parsed.value, {
      new: true,
      runValidators: true,
    })
    if (!subject) return res.status(404).json({ error: 'Subject not found.' })

    const [savedSubject] = await aggregateSubjects({ _id: subject._id })
    return res.json({ subject: serializeSubject(savedSubject) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That subject code is already in use.' })
    return next(error)
  }
})

router.delete('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid subject ID.' })
    const subject = await Subject.findById(req.params.id)
    if (!subject) return res.status(404).json({ error: 'Subject not found.' })

    await Student.updateMany(
      { enrolledSubjects: subject._id },
      { $pull: { enrolledSubjects: subject._id } },
    )
    await subject.deleteOne()
    return res.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
