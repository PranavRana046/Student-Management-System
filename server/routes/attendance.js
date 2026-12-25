import express from 'express'
import mongoose from 'mongoose'
import Attendance from '../models/Attendance.js'
import Student from '../models/Student.js'
import Subject from '../models/Subject.js'
import { requireAdministrator, requireSession } from '../middleware/auth.js'

const router = express.Router()
const attendanceStatuses = ['Present', 'Absent', 'Leave']

function isValidId(value) {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
}

function parseDateRange(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const start = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== value) return null
  return { $gte: start, $lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) }
}

function serializeAttendance(record) {
  const student = record.studentId
  const subject = record.subjectId
  return {
    id: record._id.toString(),
    studentId: student?._id?.toString() || student?.toString() || '',
    studentName: student?.fullName || '',
    enrollmentId: student?.enrollmentId || '',
    departmentId: student?.departmentId?.toString() || '',
    semester: student?.semester ?? null,
    subjectId: subject?._id?.toString() || subject?.toString() || '',
    subjectName: subject?.subjectName || '',
    subjectCode: subject?.subjectCode || '',
    date: record.date.toISOString().slice(0, 10),
    status: record.status,
    remarks: record.remarks || '',
  }
}

async function buildAttendanceFilter(req, res) {
  const filter = {}
  const isAdministrator = ['admin', 'administrator'].includes(req.student.role)

  if (!isAdministrator) {
    filter.studentId = req.student._id
  } else {
    if (req.query.studentId) {
      if (!isValidId(req.query.studentId)) {
        res.status(400).json({ error: 'Invalid student ID filter.' })
        return null
      }
      filter.studentId = new mongoose.Types.ObjectId(req.query.studentId)
    }

    if (req.query.departmentId || req.query.semester) {
      const studentFilter = {}
      if (req.query.departmentId) {
        if (!isValidId(req.query.departmentId)) {
          res.status(400).json({ error: 'Invalid department ID filter.' })
          return null
        }
        studentFilter.departmentId = new mongoose.Types.ObjectId(req.query.departmentId)
      }
      if (req.query.semester) {
        const semester = Number(req.query.semester)
        if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
          res.status(400).json({ error: 'Semester must be a number from 1 to 12.' })
          return null
        }
        studentFilter.semester = semester
      }
      const studentIds = await Student.distinct('_id', studentFilter)
      if (filter.studentId) {
        filter.studentId = studentIds.some((id) => id.equals(filter.studentId))
          ? filter.studentId
          : { $in: [] }
      } else {
        filter.studentId = { $in: studentIds }
      }
    }
  }

  if (req.query.subjectId) {
    if (!isValidId(req.query.subjectId)) {
      res.status(400).json({ error: 'Invalid subject ID filter.' })
      return null
    }
    filter.subjectId = new mongoose.Types.ObjectId(req.query.subjectId)
  }

  if (req.query.date) {
    const dateRange = parseDateRange(req.query.date)
    if (!dateRange) {
      res.status(400).json({ error: 'Date must be a valid YYYY-MM-DD value.' })
      return null
    }
    filter.date = dateRange
  }

  return filter
}

async function findAttendance(filter) {
  return Attendance.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .populate('studentId', 'fullName enrollmentId departmentId semester')
    .populate('subjectId', 'subjectName subjectCode departmentId semester')
}

async function buildSummary(filter) {
  const [result = { totals: [], subjectWise: [] }] = await Attendance.aggregate([
    { $match: filter },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalClasses: { $sum: 1 },
              presentClasses: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
              absentClasses: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
              leaveClasses: { $sum: { $cond: [{ $eq: ['$status', 'Leave'] }, 1, 0] } },
            },
          },
        ],
        subjectWise: [
          {
            $group: {
              _id: '$subjectId',
              totalClasses: { $sum: 1 },
              presentClasses: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
              absentClasses: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
              leaveClasses: { $sum: { $cond: [{ $eq: ['$status', 'Leave'] }, 1, 0] } },
            },
          },
          {
            $lookup: {
              from: Subject.collection.collectionName,
              localField: '_id',
              foreignField: '_id',
              as: 'subject',
            },
          },
          { $unwind: { path: '$subject', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              subjectId: '$_id',
              subjectName: { $ifNull: ['$subject.subjectName', 'Unknown subject'] },
              subjectCode: { $ifNull: ['$subject.subjectCode', ''] },
              totalClasses: 1,
              presentClasses: 1,
              absentClasses: 1,
              leaveClasses: 1,
              attendancePercentage: {
                $cond: [
                  { $gt: ['$totalClasses', 0] },
                  { $multiply: [{ $divide: ['$presentClasses', '$totalClasses'] }, 100] },
                  0,
                ],
              },
            },
          },
          { $sort: { subjectName: 1 } },
        ],
      },
    },
  ])
  const totals = result.totals[0] || {
    totalClasses: 0,
    presentClasses: 0,
    absentClasses: 0,
    leaveClasses: 0,
  }
  return {
    ...totals,
    attendancePercentage: totals.totalClasses
      ? Math.round((totals.presentClasses / totals.totalClasses) * 10000) / 100
      : 0,
    subjectWise: result.subjectWise,
  }
}

router.get('/roster', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const { departmentId, semester, subjectId } = req.query
    if (!isValidId(departmentId) || !isValidId(subjectId)) {
      return res.status(400).json({ error: 'Choose a valid department and subject.' })
    }
    const parsedSemester = Number(semester)
    if (!Number.isInteger(parsedSemester) || parsedSemester < 1 || parsedSemester > 12) {
      return res.status(400).json({ error: 'Choose a valid semester from 1 to 12.' })
    }

    const subject = await Subject.findById(subjectId).select('departmentId semester')
    if (
      !subject
      || !subject.departmentId?.equals(new mongoose.Types.ObjectId(departmentId))
      || subject.semester !== parsedSemester
    ) {
      return res.status(400).json({ error: 'The subject does not belong to the selected department and semester.' })
    }

    const students = await Student.find({
      departmentId: new mongoose.Types.ObjectId(departmentId),
      semester: parsedSemester,
    }).sort({ fullName: 1 }).select('fullName enrollmentId departmentId semester')
    return res.json({
      students: students.map((student) => ({
        id: student._id.toString(),
        fullName: student.fullName,
        enrollmentId: student.enrollmentId,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/summary', requireSession, async (req, res, next) => {
  try {
    const filter = await buildAttendanceFilter(req, res)
    if (!filter) return
    return res.json(await buildSummary(filter))
  } catch (error) {
    return next(error)
  }
})

router.get('/student/:studentId', requireSession, async (req, res, next) => {
  try {
    if (!isValidId(req.params.studentId)) return res.status(400).json({ error: 'Invalid student ID.' })
    const isAdministrator = ['admin', 'administrator'].includes(req.student.role)
    if (!isAdministrator && !req.student._id.equals(req.params.studentId)) {
      return res.status(403).json({ error: 'You can only view your own attendance.' })
    }
    const filter = { studentId: new mongoose.Types.ObjectId(req.params.studentId) }
    if (req.query.subjectId) {
      if (!isValidId(req.query.subjectId)) return res.status(400).json({ error: 'Invalid subject ID filter.' })
      filter.subjectId = new mongoose.Types.ObjectId(req.query.subjectId)
    }
    if (req.query.date) {
      const dateRange = parseDateRange(req.query.date)
      if (!dateRange) return res.status(400).json({ error: 'Date must be a valid YYYY-MM-DD value.' })
      filter.date = dateRange
    }
    const records = await findAttendance(filter)
    return res.json({ attendance: records.map(serializeAttendance) })
  } catch (error) {
    return next(error)
  }
})

router.get('/', requireSession, async (req, res, next) => {
  try {
    const filter = await buildAttendanceFilter(req, res)
    if (!filter) return
    const records = await findAttendance(filter)
    return res.json({ attendance: records.map(serializeAttendance) })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const { subjectId, date, records } = req.body ?? {}
    if (!isValidId(subjectId)) return res.status(400).json({ error: 'Choose a valid subject.' })
    const dateRange = parseDateRange(date)
    if (!dateRange) return res.status(400).json({ error: 'Date must be a valid YYYY-MM-DD value.' })
    if (!Array.isArray(records) || records.length === 0 || records.length > 100) {
      return res.status(400).json({ error: 'Provide between 1 and 100 attendance entries.' })
    }

    const subject = await Subject.findById(subjectId).select('departmentId semester')
    if (!subject) return res.status(404).json({ error: 'Subject not found.' })

    const studentIds = []
    for (const record of records) {
      if (!isValidId(record?.studentId)) return res.status(400).json({ error: 'Each entry needs a valid student ID.' })
      if (!attendanceStatuses.includes(record.status)) return res.status(400).json({ error: 'Each status must be Present, Absent, or Leave.' })
      if (record.remarks !== undefined && typeof record.remarks !== 'string') {
        return res.status(400).json({ error: 'Remarks must be text.' })
      }
      studentIds.push(record.studentId)
    }
    if (new Set(studentIds).size !== studentIds.length) {
      return res.status(400).json({ error: 'A student may only appear once in one attendance request.' })
    }

    const students = await Student.find({ _id: { $in: studentIds } }).select('_id departmentId semester')
    if (students.length !== studentIds.length) return res.status(400).json({ error: 'One or more students were not found.' })
    const mismatch = students.some((student) => (
      !student.departmentId
      || student.departmentId.toString() !== subject.departmentId.toString()
      || student.semester !== subject.semester
    ))
    if (mismatch) return res.status(400).json({ error: 'Every student must belong to the subject department and semester.' })

    const dateValue = dateRange.$gte
    const duplicateRecords = await Attendance.find({
      subjectId: new mongoose.Types.ObjectId(subjectId),
      date: dateValue,
      studentId: { $in: studentIds },
    }).select('studentId')
    if (duplicateRecords.length) {
      return res.status(409).json({
        error: 'Attendance already exists for one or more students on this date. Edit the existing records instead.',
        studentIds: duplicateRecords.map((record) => record.studentId.toString()),
      })
    }

    const created = await Attendance.insertMany(records.map((record) => ({
      studentId: new mongoose.Types.ObjectId(record.studentId),
      subjectId: new mongoose.Types.ObjectId(subjectId),
      date: dateValue,
      status: record.status,
      remarks: record.remarks?.trim() || '',
    })))
    return res.status(201).json({ created: created.length })
  } catch (error) {
    if (error.code === 11000 || error.writeErrors?.some((writeError) => writeError.code === 11000)) {
      return res.status(409).json({ error: 'Attendance already exists for one or more students on this date.' })
    }
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

router.put('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid attendance ID.' })
    const { status, remarks } = req.body ?? {}
    if (!attendanceStatuses.includes(status)) {
      return res.status(400).json({ error: 'Status must be Present, Absent, or Leave.' })
    }
    if (remarks !== undefined && typeof remarks !== 'string') {
      return res.status(400).json({ error: 'Remarks must be text.' })
    }

    const update = { status }
    if (remarks !== undefined) update.remarks = remarks.trim()
    const record = await Attendance.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    })
      .populate('studentId', 'fullName enrollmentId departmentId semester')
      .populate('subjectId', 'subjectName subjectCode departmentId semester')
    if (!record) return res.status(404).json({ error: 'Attendance record not found.' })
    return res.json({ attendance: serializeAttendance(record) })
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

export default router
