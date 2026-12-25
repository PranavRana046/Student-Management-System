import express from 'express'
import mongoose from 'mongoose'
import Department from '../models/Department.js'
import Faculty from '../models/Faculty.js'
import Subject from '../models/Subject.js'
import Timetable from '../models/Timetable.js'
import { requireAdministrator, requireSession } from '../middleware/auth.js'

const router = express.Router()
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const academicYearPattern = /^\d{4}-\d{4}$/
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/

function isValidId(value) {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
}

function minutesSinceMidnight(value) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function serializeTimetable(record) {
  const subject = record.subjectId
  const faculty = record.facultyId
  return {
    id: record._id.toString(),
    departmentId: record.departmentId.toString(),
    semester: record.semester,
    subjectId: subject?._id?.toString() || subject?.toString() || '',
    subject: subject?.subjectName || '',
    code: subject?.subjectCode || '',
    facultyId: faculty?._id?.toString() || faculty?.toString() || '',
    faculty: faculty?.facultyName || '',
    day: record.day,
    start: record.startTime,
    end: record.endTime,
    classroom: record.classroom,
    room: record.classroom,
    division: record.division,
    academicYear: record.academicYear,
    isSampleData: record.isSampleData,
  }
}

function timetableFilter(req, res) {
  const filter = {}
  const isAdministrator = ['admin', 'administrator'].includes(req.student.role)

  if (!isAdministrator) {
    if (!req.student.departmentId || !req.student.semester) return { departmentId: null }
    filter.departmentId = req.student.departmentId
    filter.semester = req.student.semester
    filter.division = req.student.division || 'A'
  } else {
    if (req.query.departmentId) {
      if (!isValidId(req.query.departmentId)) {
        res.status(400).json({ error: 'Invalid department ID filter.' })
        return null
      }
      filter.departmentId = new mongoose.Types.ObjectId(req.query.departmentId)
    }
    if (req.query.semester) {
      const semester = Number(req.query.semester)
      if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
        res.status(400).json({ error: 'Semester must be a number from 1 to 12.' })
        return null
      }
      filter.semester = semester
    }
    if (req.query.division) filter.division = String(req.query.division).trim()
  }
  if (req.query.day) {
    if (!weekdays.includes(req.query.day)) {
      res.status(400).json({ error: 'Invalid day filter.' })
      return null
    }
    filter.day = req.query.day
  }
  if (req.query.academicYear) filter.academicYear = String(req.query.academicYear)
  return filter
}

async function prepareTimetableValues(body, current, res) {
  const departmentId = body.departmentId || current?.departmentId.toString()
  const subjectId = body.subjectId || current?.subjectId.toString()
  const facultyId = body.facultyId || current?.facultyId.toString()
  const semester = Number(body.semester ?? current?.semester)
  const day = body.day ?? current?.day
  const startTime = body.startTime ?? current?.startTime
  const endTime = body.endTime ?? current?.endTime
  const classroom = body.classroom ?? current?.classroom
  const division = String(body.division ?? current?.division ?? 'A').trim()
  const academicYear = body.academicYear ?? current?.academicYear

  if (
    !isValidId(departmentId)
    || !isValidId(subjectId)
    || !isValidId(facultyId)
    || !Number.isInteger(semester)
    || semester < 1
    || semester > 12
    || !weekdays.includes(day)
    || !timePattern.test(startTime)
    || !timePattern.test(endTime)
    || minutesSinceMidnight(endTime) <= minutesSinceMidnight(startTime)
    || typeof classroom !== 'string'
    || !classroom.trim()
    || !division
    || typeof academicYear !== 'string'
    || !academicYearPattern.test(academicYear)
  ) {
    res.status(400).json({ error: 'Enter valid department, semester, subject, faculty, day, times, classroom, division, and academic year.' })
    return null
  }

  const [department, subject, faculty] = await Promise.all([
    Department.exists({ _id: departmentId }),
    Subject.findById(subjectId).select('departmentId semester'),
    Faculty.findById(facultyId).select('departmentId'),
  ])
  const expectedDepartment = new mongoose.Types.ObjectId(departmentId)
  if (!department || !subject || !faculty) {
    res.status(400).json({ error: 'Choose existing department, subject, and faculty records.' })
    return null
  }
  if (
    !subject.departmentId
    || !faculty.departmentId
    || !subject.departmentId.equals(expectedDepartment)
    || subject.semester !== semester
    || !faculty.departmentId.equals(expectedDepartment)
  ) {
    res.status(400).json({ error: 'The subject and faculty must belong to the selected department and semester.' })
    return null
  }

  return {
    departmentId: expectedDepartment,
    semester,
    subjectId: subject._id,
    facultyId: faculty._id,
    day,
    startTime,
    endTime,
    classroom: classroom.trim(),
    division,
    academicYear,
  }
}

async function hasScheduleConflict(values, excludeId = null) {
  const filter = {
    academicYear: values.academicYear,
    day: values.day,
    $or: [
      { facultyId: values.facultyId },
      {
        departmentId: values.departmentId,
        semester: values.semester,
        division: values.division,
      },
    ],
  }
  if (excludeId) filter._id = { $ne: excludeId }
  const records = await Timetable.find(filter).select('startTime endTime')
  const start = minutesSinceMidnight(values.startTime)
  const end = minutesSinceMidnight(values.endTime)
  return records.some((record) => (
    start < minutesSinceMidnight(record.endTime)
    && minutesSinceMidnight(record.startTime) < end
  ))
}

async function populatedTimetable(id) {
  return Timetable.findById(id)
    .populate('subjectId', 'subjectName subjectCode')
    .populate('facultyId', 'facultyName')
}

router.get('/', requireSession, async (req, res, next) => {
  try {
    const filter = timetableFilter(req, res)
    if (!filter) return
    if (filter.departmentId === null) return res.json({ timetables: [] })
    const records = await Timetable.find(filter)
      .sort({ day: 1, startTime: 1 })
      .populate('subjectId', 'subjectName subjectCode')
      .populate('facultyId', 'facultyName')
    return res.json({ timetables: records.map(serializeTimetable) })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const values = await prepareTimetableValues(req.body ?? {}, null, res)
    if (!values) return
    if (await hasScheduleConflict(values)) {
      return res.status(409).json({ error: 'This lecture overlaps another class for the division or assigned faculty.' })
    }
    const timetable = await Timetable.create(values)
    const populated = await populatedTimetable(timetable._id)
    return res.status(201).json({ timetable: serializeTimetable(populated) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'This timetable slot already exists for the division or assigned faculty.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

router.put('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid timetable ID.' })
    const timetable = await Timetable.findById(req.params.id)
    if (!timetable) return res.status(404).json({ error: 'Timetable record not found.' })
    const values = await prepareTimetableValues(req.body ?? {}, timetable, res)
    if (!values) return
    if (await hasScheduleConflict(values, timetable._id)) {
      return res.status(409).json({ error: 'This lecture overlaps another class for the division or assigned faculty.' })
    }
    Object.assign(timetable, values)
    await timetable.save()
    const populated = await populatedTimetable(timetable._id)
    return res.json({ timetable: serializeTimetable(populated) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'This timetable slot already exists for the division or assigned faculty.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

export default router
