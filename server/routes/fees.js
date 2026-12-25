import { randomUUID } from 'node:crypto'
import express from 'express'
import mongoose from 'mongoose'
import Fee from '../models/Fee.js'
import Student from '../models/Student.js'
import { requireAdministrator, requireSession } from '../middleware/auth.js'

const router = express.Router()
const feeTypes = ['Tuition', 'Examination', 'Library', 'Other']
const paymentStatuses = ['Paid', 'Partial', 'Pending']

function isValidId(value) {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
}

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date
}

function toAmount(value) {
  const amount = Number(value)
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) / 100 : null
}

function statusFor(totalAmount, paidAmount) {
  if (paidAmount >= totalAmount) return 'Paid'
  return paidAmount > 0 ? 'Partial' : 'Pending'
}

function serializeFee(fee) {
  const student = fee.studentId
  const paymentHistory = fee.paymentHistory.map((payment) => ({
    amount: payment.amount,
    paymentDate: payment.paymentDate.toISOString().slice(0, 10),
    paymentMethod: payment.paymentMethod,
    transactionId: payment.transactionId,
  }))
  return {
    id: fee._id.toString(),
    studentId: student?._id?.toString() || student?.toString() || '',
    student: student?.fullName || '',
    enrollment: student?.enrollmentId || '',
    departmentId: fee.departmentId?.toString() || '',
    semester: fee.semester ? `Semester ${fee.semester}` : '—',
    semesterNumber: fee.semester ?? null,
    academicYear: fee.academicYear,
    feeType: fee.feeType,
    totalAmount: fee.totalAmount,
    paidAmount: fee.paidAmount,
    pendingAmount: fee.pendingAmount,
    paymentStatus: fee.paymentStatus,
    paymentHistory,
    dueDate: fee.dueDate.toISOString().slice(0, 10),
    paymentDate: paymentHistory.at(-1)?.paymentDate || '—',
    total: fee.totalAmount,
    paid: fee.paidAmount,
    status: fee.paymentStatus,
    isSampleData: fee.isSampleData,
  }
}

function createAdjustmentHistory(paidAmount) {
  if (paidAmount === 0) return []
  return [{
    amount: paidAmount,
    paymentDate: new Date(),
    paymentMethod: 'Administrator adjustment',
    transactionId: `ADMIN-${randomUUID()}`,
  }]
}

function validatePaymentHistory(value, paidAmount) {
  if (!Array.isArray(value)) return { error: 'Payment history must be a list.' }
  const payments = []
  for (const payment of value) {
    const amount = toAmount(payment?.amount)
    const paymentDate = parseDate(payment?.paymentDate)
    if (
      amount === null
      || amount === 0
      || !paymentDate
      || typeof payment?.paymentMethod !== 'string'
      || !payment.paymentMethod.trim()
      || typeof payment?.transactionId !== 'string'
      || !payment.transactionId.trim()
    ) {
      return { error: 'Each payment needs a positive amount, valid date, method, and transaction ID.' }
    }
    payments.push({
      amount,
      paymentDate,
      paymentMethod: payment.paymentMethod.trim(),
      transactionId: payment.transactionId.trim(),
    })
  }
  const sum = Math.round(payments.reduce((total, payment) => total + payment.amount, 0) * 100) / 100
  if (sum !== paidAmount) return { error: 'Payment history amounts must add up to the paid amount.' }
  return { value: payments }
}

function feeFilter(req, res) {
  const filter = {}
  const isAdministrator = ['admin', 'administrator'].includes(req.student.role)
  if (!isAdministrator) {
    filter.studentId = req.student._id
  } else {
    for (const field of ['studentId', 'departmentId']) {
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
    if (req.query.paymentStatus) {
      if (!paymentStatuses.includes(req.query.paymentStatus)) {
        res.status(400).json({ error: 'Invalid payment status filter.' })
        return null
      }
      filter.paymentStatus = req.query.paymentStatus
    }
  }
  if (req.query.academicYear) filter.academicYear = String(req.query.academicYear)
  if (req.query.feeType) {
    if (!feeTypes.includes(req.query.feeType)) {
      res.status(400).json({ error: 'Invalid fee type filter.' })
      return null
    }
    filter.feeType = req.query.feeType
  }
  return filter
}

async function findStudent(studentId, res) {
  if (!isValidId(studentId)) {
    res.status(400).json({ error: 'Choose a valid student.' })
    return null
  }
  const student = await Student.findById(studentId).select('_id departmentId semester')
  if (!student) {
    res.status(404).json({ error: 'Student not found.' })
    return null
  }
  return student
}

async function prepareFeeValues(body, current, res) {
  const studentId = body.studentId || current?.studentId.toString()
  const student = await findStudent(studentId, res)
  if (!student) return null

  const feeType = body.feeType ?? current?.feeType
  const academicYear = body.academicYear ?? current?.academicYear
  const totalAmount = toAmount(body.totalAmount ?? current?.totalAmount)
  const paidAmount = toAmount(body.paidAmount ?? current?.paidAmount)
  const dueDate = body.dueDate === undefined && current
    ? current.dueDate
    : parseDate(body.dueDate)

  if (
    !feeTypes.includes(feeType)
    || typeof academicYear !== 'string'
    || !academicYear.trim()
    || totalAmount === null
    || paidAmount === null
    || paidAmount > totalAmount
    || !dueDate
  ) {
    res.status(400).json({ error: 'Enter a fee type, academic year, valid total and paid amounts, and due date.' })
    return null
  }

  let paymentHistory
  if (body.paymentHistory !== undefined) {
    const parsedHistory = validatePaymentHistory(body.paymentHistory, paidAmount)
    if (parsedHistory.error) {
      res.status(400).json({ error: parsedHistory.error })
      return null
    }
    paymentHistory = parsedHistory.value
  } else if (current && paidAmount === current.paidAmount) {
    paymentHistory = current.paymentHistory
  } else {
    paymentHistory = createAdjustmentHistory(paidAmount)
  }

  return {
    studentId: student._id,
    departmentId: student.departmentId || null,
    semester: student.semester || null,
    academicYear: academicYear.trim(),
    feeType,
    totalAmount,
    paidAmount,
    pendingAmount: Math.round((totalAmount - paidAmount) * 100) / 100,
    paymentStatus: statusFor(totalAmount, paidAmount),
    paymentHistory,
    dueDate,
  }
}

router.get('/', requireSession, async (req, res, next) => {
  try {
    const filter = feeFilter(req, res)
    if (!filter) return
    const fees = await Fee.find(filter)
      .sort({ dueDate: 1, feeType: 1 })
      .populate('studentId', 'fullName enrollmentId')
    return res.json({ fees: fees.map(serializeFee) })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const values = await prepareFeeValues(req.body ?? {}, null, res)
    if (!values) return
    const fee = await Fee.create(values)
    await fee.populate('studentId', 'fullName enrollmentId')
    return res.status(201).json({ fee: serializeFee(fee) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A fee record already exists for this student, fee type, and academic year.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

router.put('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid fee record ID.' })
    const fee = await Fee.findById(req.params.id)
    if (!fee) return res.status(404).json({ error: 'Fee record not found.' })
    const values = await prepareFeeValues(req.body ?? {}, fee, res)
    if (!values) return
    const duplicate = await Fee.exists({
      _id: { $ne: fee._id },
      studentId: values.studentId,
      academicYear: values.academicYear,
      feeType: values.feeType,
    })
    if (duplicate) return res.status(409).json({ error: 'A fee record already exists for this student, fee type, and academic year.' })

    Object.assign(fee, values)
    await fee.save()
    await fee.populate('studentId', 'fullName enrollmentId')
    return res.json({ fee: serializeFee(fee) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A fee record already exists for this student, fee type, and academic year.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

export default router
