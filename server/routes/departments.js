import express from 'express'
import mongoose from 'mongoose'
import Department from '../models/Department.js'
import Faculty from '../models/Faculty.js'
import Student from '../models/Student.js'
import Subject from '../models/Subject.js'
import { requireAdministrator, requireSession } from '../middleware/auth.js'

const router = express.Router()

function serializeDepartment(department) {
  const head = department.headOfDepartment
  return {
    id: department._id.toString(),
    departmentName: department.departmentName,
    departmentCode: department.departmentCode,
    description: department.description || '',
    headOfDepartment: head ? { id: head._id.toString(), facultyName: head.facultyName } : null,
    headOfDepartmentId: head?._id.toString() || '',
  }
}

function readDepartmentInput(body) {
  const departmentName = body?.departmentName
  const departmentCode = body?.departmentCode
  const description = body?.description ?? ''
  const headOfDepartment = body?.headOfDepartment || null

  if (
    typeof departmentName !== 'string'
    || !departmentName.trim()
    || typeof departmentCode !== 'string'
    || !departmentCode.trim()
    || typeof description !== 'string'
    || (headOfDepartment !== null && !mongoose.isValidObjectId(headOfDepartment))
  ) {
    return { error: 'Enter a department name and code, a text description, and a valid optional faculty ID.' }
  }

  return {
    value: {
      departmentName: departmentName.trim(),
      departmentCode: departmentCode.trim().toUpperCase(),
      description: description.trim(),
      headOfDepartment,
    },
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function hasDuplicateDepartment(value, id = null) {
  const query = {
    $or: [
      { departmentName: { $regex: `^${escapeRegExp(value.departmentName)}$`, $options: 'i' } },
      { departmentCode: { $regex: `^${escapeRegExp(value.departmentCode)}$`, $options: 'i' } },
    ],
  }
  if (id) query._id = { $ne: id }
  return Department.exists(query)
}

async function validateHeadOfDepartment(id, res) {
  if (!id) return true
  const facultyExists = await Faculty.exists({ _id: id })
  if (facultyExists) return true
  res.status(400).json({ error: 'Choose an existing faculty member as head of department.' })
  return false
}

router.get('/', requireSession, async (_req, res, next) => {
  try {
    const departments = await Department.find()
      .sort({ departmentName: 1 })
      .populate('headOfDepartment', 'facultyName')
    return res.json({ departments: departments.map(serializeDepartment) })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', requireSession, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid department ID.' })
    const department = await Department.findById(req.params.id).populate('headOfDepartment', 'facultyName')
    if (!department) return res.status(404).json({ error: 'Department not found.' })
    return res.json({ department: serializeDepartment(department) })
  } catch (error) {
    return next(error)
  }
})

router.post('/', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    const parsed = readDepartmentInput(req.body)
    if (parsed.error) return res.status(400).json({ error: parsed.error })
    if (await hasDuplicateDepartment(parsed.value)) {
      return res.status(409).json({ error: 'That department name or code is already in use.' })
    }
    if (!(await validateHeadOfDepartment(parsed.value.headOfDepartment, res))) return

    const department = await Department.create(parsed.value)
    await department.populate('headOfDepartment', 'facultyName')
    return res.status(201).json({ department: serializeDepartment(department) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That department name or code is already in use.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

router.put('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid department ID.' })
    const parsed = readDepartmentInput(req.body)
    if (parsed.error) return res.status(400).json({ error: parsed.error })
    if (await hasDuplicateDepartment(parsed.value, req.params.id)) {
      return res.status(409).json({ error: 'That department name or code is already in use.' })
    }
    if (!(await validateHeadOfDepartment(parsed.value.headOfDepartment, res))) return

    const department = await Department.findByIdAndUpdate(req.params.id, parsed.value, {
      new: true,
      runValidators: true,
    }).populate('headOfDepartment', 'facultyName')
    if (!department) return res.status(404).json({ error: 'Department not found.' })
    return res.json({ department: serializeDepartment(department) })
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That department name or code is already in use.' })
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message })
    return next(error)
  }
})

router.delete('/:id', requireSession, requireAdministrator, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid department ID.' })
    const department = await Department.findById(req.params.id)
    if (!department) return res.status(404).json({ error: 'Department not found.' })

    const [faculty, student, subject] = await Promise.all([
      Faculty.exists({ departmentId: department._id }),
      Student.exists({ departmentId: department._id }),
      Subject.exists({ departmentId: department._id }),
    ])
    if (faculty || student || subject) {
      return res.status(409).json({ error: 'This department is still referenced by faculty, students, or subjects. Reassign them before deleting it.' })
    }

    await department.deleteOne()
    return res.status(204).end()
  } catch (error) {
    return next(error)
  }
})

export default router
