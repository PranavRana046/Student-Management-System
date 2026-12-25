import 'dotenv/config'
import dns from 'node:dns'
import { randomInt, randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { connectToDatabase } from '../database.js'
import Department from '../models/Department.js'
import Faculty from '../models/Faculty.js'
import Fee from '../models/Fee.js'
import Result from '../models/Result.js'
import Student from '../models/Student.js'
import Subject from '../models/Subject.js'
import Timetable from '../models/Timetable.js'

dns.setServers(['8.8.8.8', '1.1.1.1'])

const SAMPLE_WRITE_BATCH_SIZE = 500
const ACADEMIC_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const LECTURE_SLOTS = [
  { startTime: '09:00', endTime: '10:00' },
  { startTime: '10:00', endTime: '11:00' },
  { startTime: '11:00', endTime: '12:00' },
  { startTime: '12:00', endTime: '13:00' },
  { startTime: '14:00', endTime: '15:00' },
  { startTime: '15:00', endTime: '16:00' },
]
const FEE_TYPES = [
  { feeType: 'Tuition', amount: 6500 },
  { feeType: 'Examination', amount: 450 },
  { feeType: 'Library', amount: 180 },
  { feeType: 'Other', amount: 350 },
]
const PAYMENT_METHODS = ['Card', 'Bank transfer', 'UPI']

function currentAcademicYear(now = new Date()) {
  const year = now.getUTCFullYear()
  const startYear = now.getUTCMonth() >= 5 ? year : year - 1
  return `${startYear}-${startYear + 1}`
}

function makeBulkUpsert(filter, document) {
  return {
    updateOne: {
      filter,
      update: { $setOnInsert: document },
      upsert: true,
    },
  }
}

function countUpserts(result) {
  if (Number.isInteger(result.upsertedCount)) return result.upsertedCount
  if (Number.isInteger(result.nUpserted)) return result.nUpserted
  return Array.isArray(result.upserted) ? result.upserted.length : 0
}

async function writeUpserts(model, operations) {
  let inserted = 0
  for (let offset = 0; offset < operations.length; offset += SAMPLE_WRITE_BATCH_SIZE) {
    const batch = operations.slice(offset, offset + SAMPLE_WRITE_BATCH_SIZE)
    if (!batch.length) continue
    const result = await model.bulkWrite(batch, { ordered: false, timestamps: false })
    inserted += countUpserts(result)
  }
  return { inserted, skipped: operations.length - inserted }
}

function resultGrade(totalMarks, maximumMarks) {
  const percentage = totalMarks / maximumMarks * 100
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B'
  if (percentage >= 60) return 'C'
  if (percentage >= 50) return 'D'
  if (percentage >= 40) return 'E'
  return 'F'
}

function makeResultMarks(pairIndex) {
  const shouldFail = pairIndex % 10 === 0
  const internalMarks = shouldFail ? randomInt(5, 13) : randomInt(18, 31)
  const externalMarks = shouldFail ? randomInt(8, 27) : randomInt(35, 71)
  const totalMarks = internalMarks + externalMarks
  return {
    internalMarks,
    externalMarks,
    totalMarks,
    maximumMarks: 100,
    grade: resultGrade(totalMarks, 100),
    resultStatus: totalMarks >= 40 ? 'Pass' : 'Fail',
  }
}

function paymentHistoryFor(paidAmount, now, feeIndex, studentIndex) {
  if (paidAmount === 0) return []
  const paymentDate = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth() - 1,
    Math.max(1, now.getUTCDate() - feeIndex),
  ))
  return [{
    amount: paidAmount,
    paymentDate,
    paymentMethod: PAYMENT_METHODS[(studentIndex + feeIndex) % PAYMENT_METHODS.length],
    transactionId: `DEMO-${randomUUID()}`,
  }]
}

function getStudentGroupKey(student, division) {
  return `${student.departmentId.toString()}:${student.semester}:${division}`
}

function overlaps(startA, endA, startB, endB) {
  const minutes = (value) => {
    const [hours, mins] = value.split(':').map(Number)
    return hours * 60 + mins
  }
  return minutes(startA) < minutes(endB) && minutes(startB) < minutes(endA)
}

function makeScheduleReservations(existingRecords) {
  return existingRecords.map((record) => ({
    departmentId: record.departmentId,
    semester: record.semester,
    division: record.division,
    facultyId: record.facultyId,
    day: record.day,
    startTime: record.startTime,
    endTime: record.endTime,
  }))
}

function canUseSlot(reservations, group, facultyId, day, slot) {
  return !reservations.some((record) => (
    record.day === day
    && overlaps(slot.startTime, slot.endTime, record.startTime, record.endTime)
    && (
      record.facultyId.equals(facultyId)
      || (
        record.departmentId.equals(group.departmentId)
        && record.semester === group.semester
        && record.division === group.division
      )
    )
  ))
}

function makeTimetablePlans(groups, departmentsById, facultiesById, existingRecords, academicYear, timestamp) {
  const reservations = makeScheduleReservations(
    existingRecords.filter((record) => !record.isSampleData),
  )
  const plans = []
  let unscheduledLectures = 0

  const orderedGroups = [...groups.values()].sort((left, right) => left.key.localeCompare(right.key))
  for (const group of orderedGroups) {
    const department = departmentsById.get(group.departmentId.toString())
    if (!department) continue
    const eligibleSubjects = group.subjects
      .map((subject) => {
        const assignedFaculty = facultiesById.get(subject.facultyId.toString())
        if (assignedFaculty?.departmentId.equals(subject.departmentId)) {
          return { subject, faculty: assignedFaculty }
        }
        const faculty = [...facultiesById.values()].find((candidate) => candidate.departmentId.equals(subject.departmentId))
        return faculty ? { subject, faculty } : null
      })
      .filter(Boolean)
      .sort((left, right) => left.subject.subjectCode.localeCompare(right.subject.subjectCode))

    group.noFacultySubjects = group.subjects.length - eligibleSubjects.length
    if (!eligibleSubjects.length) {
      continue
    }

    for (const [dayIndex, day] of ACADEMIC_DAYS.entries()) {
      for (let lectureIndex = 0; lectureIndex < 4; lectureIndex += 1) {
        const { subject, faculty } = eligibleSubjects[(dayIndex * 4 + lectureIndex) % eligibleSubjects.length]
        const preferredStart = (lectureIndex + dayIndex) % LECTURE_SLOTS.length
        const orderedSlots = [
          ...LECTURE_SLOTS.slice(preferredStart),
          ...LECTURE_SLOTS.slice(0, preferredStart),
        ]
        const slot = orderedSlots.find((candidate) => (
          canUseSlot(reservations, group, faculty._id, day, candidate)
        ))
        if (!slot) {
          unscheduledLectures += 1
          continue
        }

        const record = {
          departmentId: group.departmentId,
          semester: group.semester,
          subjectId: subject._id,
          facultyId: faculty._id,
          day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          classroom: `${department.departmentCode}-${group.semester}${LECTURE_SLOTS.indexOf(slot) + 1}01`,
          division: group.division,
          academicYear,
          isSampleData: true,
          createdAt: timestamp,
          updatedAt: timestamp,
        }
        plans.push(makeBulkUpsert({
          departmentId: group.departmentId,
          semester: group.semester,
          division: group.division,
          day,
          startTime: slot.startTime,
          academicYear,
        }, record))
        reservations.push({
          ...record,
        })
      }
    }
  }

  return { plans, unscheduledLectures }
}

async function main() {
  try {
    await connectToDatabase()
    await Promise.all([Result.init(), Fee.init(), Timetable.init()])

    const [allStudents, subjects, faculties, departments] = await Promise.all([
      Student.find().select('_id role enrollmentId departmentId semester division'),
      Subject.find().select('_id subjectName subjectCode departmentId semester facultyId'),
      Faculty.find().select('_id departmentId'),
      Department.find().select('_id departmentCode departmentName'),
    ])
    const students = allStudents.filter((student) => !['admin', 'administrator'].includes(student.role))
    const now = new Date()
    const timestamp = new Date(now)
    const academicYear = currentAcademicYear(now)
    const studentsByGroup = new Map()
    const subjectsByDepartmentSemester = new Map()
    const departmentsById = new Map(departments.map((department) => [department._id.toString(), department]))
    const facultiesById = new Map(faculties.map((faculty) => [faculty._id.toString(), faculty]))
    const skippedStudents = []
    const studentsUsingDefaultDivision = []
    const missingDepartmentSubjects = new Set()
    const resultPlans = []
    const feePlans = []
    let matchingPairs = 0
    let pairIndex = 0

    for (const subject of subjects) {
      if (!subject.departmentId || !Number.isInteger(subject.semester)) continue
      const key = `${subject.departmentId.toString()}:${subject.semester}`
      const matching = subjectsByDepartmentSemester.get(key) || []
      matching.push(subject)
      subjectsByDepartmentSemester.set(key, matching)
    }

    for (const student of students) {
      const hasDepartment = Boolean(student.departmentId)
      const hasSemester = Number.isInteger(student.semester)
      if (!hasDepartment || !hasSemester) {
        const missing = [
          !hasDepartment && 'departmentId',
          !hasSemester && 'semester',
        ].filter(Boolean)
        skippedStudents.push(`${student.enrollmentId || student._id.toString()}: missing ${missing.join(' and ')}`)
        continue
      }

      const groupKey = `${student.departmentId.toString()}:${student.semester}`
      const matchingSubjects = subjectsByDepartmentSemester.get(groupKey) || []
      const division = student.division?.trim() || 'A'
      if (!student.division?.trim()) studentsUsingDefaultDivision.push(student.enrollmentId || student._id.toString())
      const departmentId = student.departmentId
      const departmentExists = departmentsById.has(departmentId.toString())
      if (!departmentExists) {
        skippedStudents.push(`${student.enrollmentId || student._id.toString()}: department record not found`)
        continue
      }

      const groupKeyWithDivision = getStudentGroupKey(student, division)
      let group = studentsByGroup.get(groupKeyWithDivision)
      if (!group) {
        group = {
          key: groupKeyWithDivision,
          departmentId,
          semester: student.semester,
          division,
          subjects: matchingSubjects,
          noFacultySubjects: 0,
        }
        studentsByGroup.set(groupKeyWithDivision, group)
      }

      if (!matchingSubjects.length) continue
      matchingPairs += matchingSubjects.length
      for (const subject of matchingSubjects) {
        const marks = makeResultMarks(pairIndex)
        pairIndex += 1
        resultPlans.push(makeBulkUpsert({
          studentId: student._id,
          subjectId: subject._id,
          examType: 'Final',
          academicYear,
        }, {
          studentId: student._id,
          subjectId: subject._id,
          departmentId,
          semester: student.semester,
          examType: 'Final',
          academicYear,
          ...marks,
          isSampleData: true,
          createdAt: timestamp,
          updatedAt: timestamp,
        }))
      }
    }

    for (const [studentIndex, student] of students.entries()) {
      for (const [feeIndex, feeType] of FEE_TYPES.entries()) {
        const totalAmount = feeType.amount + ((studentIndex * 37 + feeIndex * 23) % 101)
        const paymentStatus = ['Paid', 'Partial', 'Pending'][(studentIndex + feeIndex) % 3]
        const paidAmount = paymentStatus === 'Paid'
          ? totalAmount
          : paymentStatus === 'Partial'
            ? Math.round(totalAmount * 0.45 * 100) / 100
            : 0
        const pendingAmount = Math.round((totalAmount - paidAmount) * 100) / 100
        const dueDate = new Date(Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() + 14 + feeIndex * 7,
        ))
        const paymentHistory = paymentHistoryFor(paidAmount, now, feeIndex, studentIndex)
        feePlans.push(makeBulkUpsert({
          studentId: student._id,
          academicYear,
          feeType: feeType.feeType,
        }, {
          studentId: student._id,
          departmentId: student.departmentId || null,
          semester: Number.isInteger(student.semester) ? student.semester : null,
          academicYear,
          feeType: feeType.feeType,
          totalAmount,
          paidAmount,
          pendingAmount,
          paymentStatus,
          paymentHistory,
          dueDate,
          isSampleData: true,
          createdAt: timestamp,
          updatedAt: timestamp,
        }))
      }
    }

    const existingTimetables = await Timetable.find({ academicYear })
      .select('departmentId semester division facultyId day startTime endTime isSampleData')
    const { plans: timetablePlans, unscheduledLectures } = makeTimetablePlans(
      studentsByGroup,
      departmentsById,
      facultiesById,
      existingTimetables,
      academicYear,
      timestamp,
    )

    const [resultsSummary, feesSummary, timetableSummary] = await Promise.all([
      writeUpserts(Result, resultPlans),
      writeUpserts(Fee, feePlans),
      writeUpserts(Timetable, timetablePlans),
    ])
    const subjectsWithoutFaculty = [...studentsByGroup.values()]
      .reduce((total, group) => total + group.noFacultySubjects, 0)
    for (const student of students) {
      if (student.departmentId && Number.isInteger(student.semester)) {
        const key = `${student.departmentId.toString()}:${student.semester}`
        if (!subjectsByDepartmentSemester.has(key)) missingDepartmentSubjects.add(student.enrollmentId || student._id.toString())
      }
    }

    console.log('[DEMO SAMPLE DATA] Academic records are fictional sample data, not genuine university records.')
    console.log(`Academic year: ${academicYear}`)
    console.log(`Total students processed: ${students.length}`)
    console.log(`Total subjects processed: ${subjects.length}`)
    console.log(`Total faculties processed: ${faculties.length}`)
    console.log(`Total departments processed: ${departments.length}`)
    console.log(`Matching student-subject pairs: ${matchingPairs}`)
    console.log(`Results inserted: ${resultsSummary.inserted}; skipped because they already existed: ${resultsSummary.skipped}`)
    console.log(`Fee records inserted: ${feesSummary.inserted}; skipped because they already existed: ${feesSummary.skipped}`)
    console.log(`Timetable records inserted: ${timetableSummary.inserted}; skipped because they already existed: ${timetableSummary.skipped}`)
    console.log(`Students skipped for results/timetable due to missing department or semester: ${skippedStudents.length}`)
    console.log(`Students assigned sample division A because division was missing: ${studentsUsingDefaultDivision.length}`)
    console.log(`Students with no matching subjects: ${missingDepartmentSubjects.size}`)
    console.log(`Timetable lecture slots skipped due to conflicts: ${unscheduledLectures}`)
    console.log(`Matching subjects without an eligible department faculty: ${subjectsWithoutFaculty}`)
    if (skippedStudents.length) console.log(`Skipped student details: ${skippedStudents.join('; ')}`)
    if (missingDepartmentSubjects.size) console.log(`No-subject students: ${[...missingDepartmentSubjects].join(', ')}`)
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  }
}

main().catch((error) => {
  console.error('[DEMO SAMPLE DATA] Academic data seeding failed.', error)
  process.exitCode = 1
})
