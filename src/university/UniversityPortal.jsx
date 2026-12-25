import { useEffect, useState } from 'react'
import {
  departments,
  sampleActivities,
  sampleAttendance,
  sampleExams,
  sampleFees,
  sampleResults,
  sampleStudents,
  sampleSubjects,
  sampleTimetable,
  semesters,
  weekDays,
} from './sampleData.js'
import './UniversityPortal.css'

const adminNavigation = [
  { id: 'dashboard', label: 'Overview', icon: '⌂' },
  { id: 'students', label: 'Students', icon: '♙' },
  { id: 'departments', label: 'Departments', icon: '▦' },
  { id: 'attendance', label: 'Attendance', icon: '◷' },
  { id: 'subjects', label: 'Subjects', icon: '▤' },
  { id: 'exams', label: 'Exams & results', icon: '▧' },
  { id: 'fees', label: 'Fees', icon: '$' },
  { id: 'timetable', label: 'Timetable', icon: '▦' },
]

const studentNavigation = [
  { id: 'dashboard', label: 'My dashboard', icon: '⌂' },
  { id: 'profile', label: 'My profile', icon: '♙' },
  { id: 'subjects', label: 'My subjects', icon: '▤' },
  { id: 'attendance', label: 'My attendance', icon: '◷' },
  { id: 'exams', label: 'My results', icon: '▧' },
  { id: 'fees', label: 'My fees', icon: '$' },
  { id: 'timetable', label: 'My timetable', icon: '▦' },
]

const subjectFields = [
  { name: 'name', label: 'Subject name', required: true },
  { name: 'code', label: 'Subject code', required: true },
  { name: 'department', label: 'Department', type: 'select', options: departments },
  { name: 'semester', label: 'Semester', type: 'select', options: semesters },
  { name: 'credits', label: 'Credits', type: 'number', required: true },
  { name: 'faculty', label: 'Assigned faculty', required: true },
  { name: 'enrolled', label: 'Enrolled students', type: 'number' },
]

const subjectApiFields = [
  { name: 'subjectName', label: 'Subject name', required: true },
  { name: 'subjectCode', label: 'Subject code', required: true },
  { name: 'semester', label: 'Semester', type: 'select', options: Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: `Semester ${index + 1}` })) },
  { name: 'departmentId', label: 'Department', type: 'select', required: true },
  { name: 'credits', label: 'Credits', type: 'number', required: true },
  { name: 'facultyId', label: 'Assigned faculty', type: 'select', required: true },
]

const departmentApiFields = [
  { name: 'departmentName', label: 'Department name', required: true },
  { name: 'departmentCode', label: 'Department code', required: true },
  { name: 'description', label: 'Description', wide: true },
  { name: 'headOfDepartmentId', label: 'Head of department', type: 'select' },
]

const attendanceFields = [
  { name: 'student', label: 'Student name', required: true, options: sampleStudents.map((item) => item.name) },
  { name: 'enrollment', label: 'Enrollment number', required: true },
  { name: 'subject', label: 'Subject', type: 'select', options: sampleSubjects.map((item) => item.name) },
  { name: 'date', label: 'Date', type: 'date', required: true },
  { name: 'status', label: 'Attendance status', type: 'select', options: ['Present', 'Absent', 'Leave'] },
]

const examFields = [
  { name: 'name', label: 'Examination name', required: true },
  { name: 'subject', label: 'Subject', type: 'select', options: sampleSubjects.map((item) => item.name) },
  { name: 'code', label: 'Subject code', required: true },
  { name: 'date', label: 'Exam date', type: 'date', required: true },
  { name: 'semester', label: 'Semester', type: 'select', options: semesters },
  { name: 'status', label: 'Status', type: 'select', options: ['Upcoming', 'Published'] },
]

const resultFields = [
  { name: 'student', label: 'Student name', required: true },
  { name: 'enrollment', label: 'Enrollment number', required: true },
  { name: 'subject', label: 'Subject', type: 'select', options: sampleSubjects.map((item) => item.name) },
  { name: 'code', label: 'Subject code', required: true },
  { name: 'semester', label: 'Semester', type: 'select', options: semesters },
  { name: 'internal', label: 'Internal marks', type: 'number', required: true },
  { name: 'external', label: 'External marks', type: 'number', required: true },
  { name: 'max', label: 'Maximum marks', type: 'number', required: true },
  { name: 'grade', label: 'Grade', required: true },
  { name: 'status', label: 'Result status', type: 'select', options: ['Passed', 'Needs review', 'Published'] },
]

const feeFields = [
  { name: 'student', label: 'Student name', required: true },
  { name: 'enrollment', label: 'Enrollment number', required: true },
  { name: 'semester', label: 'Semester', type: 'select', options: semesters },
  { name: 'total', label: 'Total fees', type: 'number', required: true },
  { name: 'paid', label: 'Paid amount', type: 'number', required: true },
  { name: 'paymentDate', label: 'Payment date', type: 'date' },
]

const timetableFields = [
  { name: 'day', label: 'Day', type: 'select', options: weekDays },
  { name: 'start', label: 'Start time', type: 'time', required: true },
  { name: 'end', label: 'End time', type: 'time', required: true },
  { name: 'subject', label: 'Subject', type: 'select', options: sampleSubjects.map((item) => item.name) },
  { name: 'code', label: 'Subject code', required: true },
  { name: 'faculty', label: 'Faculty', required: true },
  { name: 'room', label: 'Classroom', required: true },
  { name: 'semester', label: 'Semester', type: 'select', options: semesters },
  { name: 'division', label: 'Division', type: 'select', options: ['A', 'B', 'C'] },
]

const studentFallback = sampleStudents[0]
const money = (amount) => `$${Number(amount || 0).toLocaleString('en-US')}`
const currentDate = new Date().toISOString().slice(0, 10)
const activeAcademicYear = (() => {
  const year = new Date().getUTCFullYear()
  const startYear = new Date().getUTCMonth() >= 5 ? year : year - 1
  return `${startYear}-${startYear + 1}`
})()

async function readApiResponse(response) {
  const body = await response.text()
  let data = {}
  if (body.trim()) {
    try {
      data = JSON.parse(body)
    } catch {
      throw new Error('The API returned an invalid response.')
    }
  }
  if (!response.ok) throw new Error(data.error || 'The request failed.')
  return data
}

function Avatar({ name, small = false }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return (
    <span className={`univ-avatar${small ? ' small' : ''}`} aria-label={`${name} profile picture`}>
      <svg viewBox="0 0 48 48" role="img" aria-hidden="true">
        <circle cx="24" cy="24" r="24" fill="#e8e5f6" />
        <path d="M8 48c1-10 7-15 16-15s15 5 16 15" fill="#7770b6" />
        <path d="M14 20c0-7 4-11 10-11s10 4 10 11-4 11-10 11-10-4-10-11Z" fill="#d99d78" />
        <path d="M13 20c0-9 4-14 12-14 6 0 10 5 10 13-5-1-8-4-10-7-2 4-6 7-12 8Z" fill="#3c3547" />
      </svg>
      <span className="sr-only">{initials}</span>
    </span>
  )
}

function Icon({ children }) {
  return <span className="univ-icon" aria-hidden="true">{children}</span>
}

function MetricCard({ label, value, note, icon, tone = 'violet' }) {
  return (
    <article className="univ-metric">
      <div className={`metric-icon ${tone}`}><Icon>{icon}</Icon></div>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  )
}

function BarChart({ title, data, color = '#7569c7' }) {
  const max = Math.max(...data.map((item) => item.value), 1)
  return (
    <section className="univ-card chart-card">
      <div className="card-heading"><div><p className="univ-kicker">AT A GLANCE</p><h3>{title}</h3></div><span className="chart-period">This year</span></div>
      <div className="bar-chart" role="img" aria-label={`${title} chart`}>
        {data.map((item) => (
          <div className="bar-column" key={item.label}>
            <span className="bar-value">{item.value}{item.suffix || ''}</span>
            <div className="bar-track"><span style={{ height: `${Math.max(7, item.value / max * 100)}%`, background: color }} /></div>
            <small>{item.label}</small>
          </div>
        ))}
      </div>
    </section>
  )
}

function DataTable({ columns, rows, emptyText = 'No matching records found.' }) {
  return (
    <div className="univ-table-wrap">
      <table className="univ-table">
        <thead><tr>{columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map((row) => (
            <tr key={row.id}>{columns.map((column) => <td key={column.label}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>
          )) : <tr><td colSpan={columns.length}><div className="univ-empty"><span>⌕</span><strong>{emptyText}</strong><small>Try changing your search or filters.</small></div></td></tr>}
        </tbody>
      </table>
    </div>
  )
}

function Modal({ dialog, onClose, onSubmit, onDelete, error = '' }) {
  if (!dialog) return null
  const { mode, title, fields = [], record = {}, description, notice } = dialog
  const isDelete = mode === 'delete'
  const isView = mode === 'view'
  return (
    <div className="univ-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="univ-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-header">
          <div><p className="univ-kicker">UNIVERSITY PORTAL</p><h2 id="modal-title">{title}</h2></div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>×</button>
        </header>
        {isDelete ? (
          <div className="modal-body"><p>{description || 'This sample record will be removed from this demo session.'}</p>{error && <p className="form-message error" role="alert">{error}</p>}<div className="modal-actions"><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button danger" type="button" onClick={onDelete}>Delete record</button></div></div>
        ) : isView ? (
          <div className="modal-body"><dl className="detail-list">{Object.entries(record).filter(([key]) => key !== 'id' && key !== 'image').map(([key, value]) => <div key={key}><dt>{key.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase())}</dt><dd>{String(value ?? '—')}</dd></div>)}</dl><div className="modal-actions"><button className="button primary" type="button" onClick={onClose}>Done</button></div></div>
        ) : (
          <form className="modal-body" onSubmit={(event) => { event.preventDefault(); onSubmit(new FormData(event.currentTarget)) }}>
            {notice && <p className="muted-copy">{notice}</p>}
            <div className="form-grid">
              {fields.map((field) => (
                <label key={field.name} className={field.wide ? 'wide' : ''}>
                  <span>{field.label}</span>
                  {field.options ? (
                    <select name={field.name} defaultValue={record[field.name] ?? (typeof field.options[0] === 'object' ? field.options[0].value : field.options[0])} required={field.required}>
                      {field.options.map((option) => {
                        const value = typeof option === 'object' ? option.value : option
                        const label = typeof option === 'object' ? option.label : option
                        return <option key={value} value={value}>{label}</option>
                      })}
                    </select>
                  ) : (
                    <input name={field.name} type={field.type || 'text'} defaultValue={record[field.name] ?? ''} required={field.required} min={field.type === 'number' ? 0 : undefined} />
                  )}
                </label>
              ))}
            </div>
            {error && <p className="form-message error" role="alert">{error}</p>}
            <div className="modal-actions"><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="submit">Save changes</button></div>
          </form>
        )}
      </section>
    </div>
  )
}

function StatusBadge({ children }) {
  const statusClass = String(children).toLowerCase().replace(/\s+/g, '-')
  return <span className={`univ-status ${statusClass}`}>{children}</span>
}

function getStudentSampleRows(list, student, sourceKey = 'enrollment') {
  const match = list.filter((row) => row[sourceKey] === student.enrollmentId)
  if (match.length) return match
  return list.filter((row) => row[sourceKey] === studentFallback.enrollment).map((row) => ({
    ...row,
    student: student.fullName || student.name || studentFallback.name,
    enrollment: student.enrollmentId || studentFallback.enrollment,
  }))
}

export default function UniversityPortal({ student, isDemo, onSignOut, busy }) {
  const studentName = student?.fullName || student?.name || 'Student'
  const accountRole = String(student?.role || 'student').trim().toLowerCase()
  const isAdmin = !isDemo && ['admin', 'administrator'].includes(accountRole)
  const sampleStudent = sampleStudents.find((item) => item.enrollment === student?.enrollmentId) || studentFallback
  const myStudentRecord = {
    ...sampleStudent,
    name: studentName,
    enrollment: student?.enrollmentId || sampleStudent.enrollment,
    email: student?.email || sampleStudent.email,
    phone: student?.phone || sampleStudent.phone,
    department: student?.department || sampleStudent.department,
    semester: typeof student?.semester === 'number'
      ? `Semester ${student.semester}`
      : student?.semester || sampleStudent.semester,
    division: student?.division || (isDemo ? sampleStudent.division : 'A'),
    year: student?.year || sampleStudent.year,
    admission: student?.admission || sampleStudent.admission,
  }
  const navigation = isAdmin ? adminNavigation : studentNavigation
  const [section, setSection] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [semesterFilter, setSemesterFilter] = useState('All semesters')
  const [departmentFilter, setDepartmentFilter] = useState('All departments')
  const [subjectFilter, setSubjectFilter] = useState('All subjects')
  const [dateFilter, setDateFilter] = useState('')
  const [dayFilter, setDayFilter] = useState('All days')
  const [divisionFilter, setDivisionFilter] = useState('All divisions')
  const [timetableView, setTimetableView] = useState('Week')
  const [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState('')
  const [subjectError, setSubjectError] = useState('')
  const [subjectLoading, setSubjectLoading] = useState(!isDemo)
  const [departmentError, setDepartmentError] = useState('')
  const [departmentLoading, setDepartmentLoading] = useState(isAdmin)
  const [academicError, setAcademicError] = useState('')
  const [academicLoading, setAcademicLoading] = useState(!isDemo)
  const [students] = useState(sampleStudents)
  const [studentOptions, setStudentOptions] = useState([])
  const [subjects, setSubjects] = useState(() => isDemo ? sampleSubjects : [])
  const [faculties, setFaculties] = useState([])
  const [departmentRecords, setDepartmentRecords] = useState([])
  const [attendance, setAttendance] = useState(sampleAttendance)
  const [exams, setExams] = useState(sampleExams)
  const [results, setResults] = useState(sampleResults)
  const [fees, setFees] = useState(sampleFees)
  const [timetable, setTimetable] = useState(sampleTimetable)

  useEffect(() => {
    if (isDemo) return undefined

    const controller = new AbortController()

    async function loadSubjects() {
      try {
        const response = await fetch('/api/subjects', { signal: controller.signal })
        const data = await readApiResponse(response)
        if (controller.signal.aborted) return
        if (!Array.isArray(data.subjects)) throw new Error('The subject service returned an invalid subject list.')
        setSubjects(data.subjects)
      } catch (error) {
        if (!controller.signal.aborted) {
          setSubjects([])
          setSubjectError(error instanceof Error ? error.message : 'Could not load subjects.')
        }
      }

      if (isAdmin && !controller.signal.aborted) {
        try {
          const response = await fetch('/api/faculties', { signal: controller.signal })
          const data = await readApiResponse(response)
          if (!controller.signal.aborted) setFaculties(Array.isArray(data.faculties) ? data.faculties : [])
        } catch (error) {
          if (!controller.signal.aborted) {
            setFaculties([])
            setSubjectError(error instanceof Error ? error.message : 'Could not load faculty records.')
          }
        }
      }
      if (isAdmin && !controller.signal.aborted) {
        try {
          const response = await fetch('/api/departments', { signal: controller.signal })
          const data = await readApiResponse(response)
          if (!controller.signal.aborted) setDepartmentRecords(Array.isArray(data.departments) ? data.departments : [])
        } catch (error) {
          if (!controller.signal.aborted) {
            setDepartmentRecords([])
            setDepartmentError(error instanceof Error ? error.message : 'Could not load departments.')
          }
        }
      }
      if (!controller.signal.aborted) setSubjectLoading(false)
      if (!controller.signal.aborted) setDepartmentLoading(false)
    }

    loadSubjects()
    return () => controller.abort()
  }, [isDemo, isAdmin, student?.enrollmentId])

  useEffect(() => {
    if (isDemo) return undefined

    const controller = new AbortController()

    async function loadAcademicRecords() {
      try {
        const requests = [
          fetch('/api/results', { signal: controller.signal }),
          fetch('/api/fees', { signal: controller.signal }),
          fetch('/api/timetable', { signal: controller.signal }),
        ]
        if (isAdmin) requests.push(fetch('/api/results/options', { signal: controller.signal }))
        const responses = await Promise.all(requests)
        const data = await Promise.all(responses.map(readApiResponse))
        if (controller.signal.aborted) return
        if (
          !Array.isArray(data[0].results)
          || !Array.isArray(data[1].fees)
          || !Array.isArray(data[2].timetables)
        ) {
          throw new Error('The academic services returned an invalid response.')
        }
        setResults(data[0].results)
        setFees(data[1].fees)
        setTimetable(data[2].timetables.map((record) => ({
          ...record,
          semester: `Semester ${record.semester}`,
        })))
        if (isAdmin) {
          if (!Array.isArray(data[3].students)) throw new Error('The student options service returned an invalid response.')
          setStudentOptions(data[3].students)
        }
        setAcademicError('')
      } catch (error) {
        if (!controller.signal.aborted) {
          setResults([])
          setFees([])
          setTimetable([])
          setStudentOptions([])
          setAcademicError(error instanceof Error ? error.message : 'Could not load academic records.')
        }
      } finally {
        if (!controller.signal.aborted) setAcademicLoading(false)
      }
    }

    loadAcademicRecords()
    return () => controller.abort()
  }, [isDemo, isAdmin, student?.enrollmentId])

  const mySubjects = isDemo
    ? subjects.filter((item) => item.department === myStudentRecord.department && item.semester === myStudentRecord.semester)
    : subjects
  const myAttendance = getStudentSampleRows(attendance, student)
  const myResults = isDemo ? getStudentSampleRows(results, student) : results
  const myFees = isDemo ? getStudentSampleRows(fees, student) : fees
  const myTimetable = isDemo
    ? timetable.filter((row) => row.semester === myStudentRecord.semester
      && row.division === myStudentRecord.division
      && mySubjects.some((subject) => subject.code === row.code))
    : timetable
  const nameFiltered = (rows, ...fields) => rows.filter((row) => fields.some((field) => String(row[field] || '').toLowerCase().includes(query.toLowerCase())))
  const semesterFiltered = (rows) => rows.filter((row) => semesterFilter === 'All semesters' || row.semester === semesterFilter)
  const subjectNames = subjects.map((item) => item.name)
  const subjectSemesters = [...new Set(subjects.map((item) => item.semester))]
  const subjectDepartments = [...new Set(subjects.map((item) => item.department))]
  const subjectsFiltered = nameFiltered(subjects, 'name', 'code', 'faculty', 'department')
    .filter((row) => semesterFilter === 'All semesters' || row.semester === semesterFilter)
    .filter((row) => departmentFilter === 'All departments' || row.department === departmentFilter)
  const departmentsFiltered = nameFiltered(departmentRecords, 'departmentName', 'departmentCode', 'description')
  const resultsFiltered = semesterFiltered(nameFiltered(results, 'student', 'enrollment', 'subject', 'code'))
    .filter((row) => subjectFilter === 'All subjects' || row.subject === subjectFilter)
  const feesFiltered = nameFiltered(fees, 'student', 'enrollment')
    .filter((row) => semesterFilter === 'All semesters' || row.semester === semesterFilter)
  const timetableFiltered = timetable
    .filter((row) => semesterFilter === 'All semesters' || row.semester === semesterFilter)
    .filter((row) => dayFilter === 'All days' || row.day === dayFilter)
    .filter((row) => divisionFilter === 'All divisions' || row.division === divisionFilter)
    .filter((row) => !query || `${row.subject} ${row.code} ${row.faculty} ${row.room}`.toLowerCase().includes(query.toLowerCase()))
  const mySubjectsFiltered = nameFiltered(mySubjects, 'name', 'code', 'faculty', 'department')
  const myAttendanceFiltered = nameFiltered(myAttendance, 'student', 'subject', 'code')
    .filter((row) => subjectFilter === 'All subjects' || row.subject === subjectFilter)
    .filter((row) => !dateFilter || row.date === dateFilter)
  const myResultsFiltered = semesterFiltered(nameFiltered(myResults, 'student', 'subject', 'code'))
    .filter((row) => subjectFilter === 'All subjects' || row.subject === subjectFilter)
  const myFeesFiltered = nameFiltered(myFees, 'student', 'enrollment')
    .filter((row) => semesterFilter === 'All semesters' || row.semester === semesterFilter)
  const myTimetableFiltered = timetable
    .filter((row) => myTimetable.some((item) => item.id === row.id))
    .filter((row) => semesterFilter === 'All semesters' || row.semester === semesterFilter)
    .filter((row) => dayFilter === 'All days' || row.day === dayFilter)

  const toastNotice = (message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }

  const subjectRecordColumns = [
    { label: 'Subject name', render: (row) => <div className="subject-cell"><span className="subject-mark">{row.code.slice(0, 2)}</span><div><strong>{row.name}</strong><small>{row.code}</small></div></div> },
    { label: 'Semester', key: 'semester' },
    { label: 'Faculty name', key: 'faculty' },
    { label: 'Total students enrolled', key: 'enrolled' },
    ...(isAdmin ? [{ label: 'Actions', render: (row) => <RowActions onView={() => setDialog({ mode: 'view', title: 'Subject details', record: row })} onEdit={() => openEdit('subject', row)} onDelete={() => askDelete('subject', row)} /> }] : []),
  ]

  function getAcademicApiFields(type) {
    const studentOptionsForForm = studentOptions.map((option) => ({
      value: option.id,
      label: `${option.fullName} · ${option.enrollmentId}`,
    }))
    const subjectOptionsForForm = subjects.map((subject) => ({
      value: subject.id,
      label: `${subject.name} · ${subject.code} · ${subject.semester}`,
    }))
    if (type === 'result') {
      return [
        { name: 'studentId', label: 'Student', type: 'select', required: true, options: studentOptionsForForm },
        { name: 'subjectId', label: 'Subject', type: 'select', required: true, options: subjectOptionsForForm },
        { name: 'examType', label: 'Exam type', type: 'select', required: true, options: ['Internal', 'External', 'Final'] },
        { name: 'academicYear', label: 'Academic year', required: true },
        { name: 'internalMarks', label: 'Internal marks', type: 'number', required: true },
        { name: 'externalMarks', label: 'External marks', type: 'number', required: true },
        { name: 'maximumMarks', label: 'Maximum marks', type: 'number', required: true },
      ]
    }
    if (type === 'fee') {
      return [
        { name: 'studentId', label: 'Student', type: 'select', required: true, options: studentOptionsForForm },
        { name: 'feeType', label: 'Fee type', type: 'select', required: true, options: ['Tuition', 'Examination', 'Library', 'Other'] },
        { name: 'academicYear', label: 'Academic year', required: true },
        { name: 'totalAmount', label: 'Total amount', type: 'number', required: true },
        { name: 'paidAmount', label: 'Paid amount', type: 'number', required: true },
        { name: 'dueDate', label: 'Due date', type: 'date', required: true },
      ]
    }
    const departmentOptions = departmentRecords.map((department) => ({
      value: department.id,
      label: `${department.departmentName} (${department.departmentCode})`,
    }))
    const semesterOptions = [...new Set(subjects.map((subject) => String(subject.semester).match(/\d+/)?.[0]).filter(Boolean))]
      .map((semester) => ({ value: semester, label: `Semester ${semester}` }))
    const facultyOptions = faculties.map((faculty) => ({
      value: faculty.id,
      label: `${faculty.facultyName} · ${faculty.designation}`,
    }))
    return [
      { name: 'departmentId', label: 'Department', type: 'select', required: true, options: departmentOptions },
      { name: 'semester', label: 'Semester', type: 'select', required: true, options: semesterOptions },
      { name: 'subjectId', label: 'Subject', type: 'select', required: true, options: subjectOptionsForForm },
      { name: 'facultyId', label: 'Faculty', type: 'select', required: true, options: facultyOptions },
      { name: 'day', label: 'Day', type: 'select', required: true, options: weekDays },
      { name: 'startTime', label: 'Start time', type: 'time', required: true },
      { name: 'endTime', label: 'End time', type: 'time', required: true },
      { name: 'classroom', label: 'Classroom', required: true },
      { name: 'division', label: 'Division', required: true, options: ['A', 'B', 'C'] },
      { name: 'academicYear', label: 'Academic year', required: true },
    ]
  }

  function openEdit(type, row) {
    if (!isAdmin) return
    const config = formConfigs[type]
    const apiSubject = type === 'subject' && !isDemo
    const apiDepartment = type === 'department' && !isDemo
    const apiAcademic = !isDemo && ['result', 'fee', 'timetable'].includes(type)
    const fields = apiSubject
      ? getSubjectApiFields(faculties, departmentRecords)
      : apiDepartment
        ? getDepartmentApiFields(faculties)
        : apiAcademic
          ? getAcademicApiFields(type)
          : config.fields
    const record = apiSubject
      ? {
          subjectName: row.name,
          subjectCode: row.code,
          semester: row.semester.replace(/^Semester\s+/i, ''),
          departmentId: row.departmentId,
          facultyId: row.facultyId,
          credits: row.credits,
        }
      : apiAcademic
        ? {
            ...row,
            semester: row.semesterNumber ?? Number(String(row.semester).match(/\d+/)?.[0]),
          }
      : row
    setSubjectError('')
    setDepartmentError('')
    setAcademicError('')
    setDialog({ mode: 'form', title: `Edit ${config.label}`, fields, record, type, id: row.id })
  }

  function openAdd(type) {
    if (!isAdmin) return
    const config = formConfigs[type]
    const apiSubject = type === 'subject' && !isDemo
    const apiDepartment = type === 'department' && !isDemo
    const apiAcademic = !isDemo && ['result', 'fee', 'timetable'].includes(type)
    const fields = apiSubject
      ? getSubjectApiFields(faculties, departmentRecords)
      : apiDepartment
        ? getDepartmentApiFields(faculties)
        : apiAcademic
          ? getAcademicApiFields(type)
          : config.fields
    const firstStudent = studentOptions[0]
    const firstSubject = subjects.find((subject) => (
      firstStudent
      && subject.departmentId === firstStudent.departmentId
      && Number(String(subject.semester).match(/\d+/)?.[0]) === firstStudent.semester
    )) || subjects[0]
    const record = apiSubject
      ? { semester: '4', departmentId: departmentRecords[0]?.id || student?.departmentId || '', facultyId: faculties[0]?.id || '', credits: 3 }
      : apiDepartment
        ? { headOfDepartmentId: '' }
        : apiAcademic && type === 'result'
          ? {
              studentId: firstStudent?.id || '',
              subjectId: firstSubject?.id || '',
              examType: 'Final',
              academicYear: activeAcademicYear,
              internalMarks: 24,
              externalMarks: 58,
              maximumMarks: 100,
            }
          : apiAcademic && type === 'fee'
            ? {
                studentId: firstStudent?.id || '',
                feeType: 'Tuition',
                academicYear: activeAcademicYear,
                totalAmount: 6500,
                paidAmount: 0,
                dueDate: currentDate,
              }
            : apiAcademic && type === 'timetable'
              ? {
                  departmentId: firstSubject?.departmentId || departmentRecords[0]?.id || '',
                  semester: firstSubject ? String(firstSubject.semester).match(/\d+/)?.[0] : '1',
                  subjectId: firstSubject?.id || '',
                  facultyId: firstSubject?.facultyId || faculties[0]?.id || '',
                  day: 'Monday',
                  startTime: '09:00',
                  endTime: '10:00',
                  classroom: `${departmentRecords.find((department) => department.id === firstSubject?.departmentId)?.departmentCode || 'DEMO'}-101`,
                  division: firstStudent?.division || 'A',
                  academicYear: activeAcademicYear,
                }
        : config.defaults || {}
    setSubjectError('')
    setDepartmentError('')
    setAcademicError('')
    const notice = apiSubject && (!faculties.length || !departmentRecords.length)
      ? 'Departments and faculty records must exist before you can assign them to a subject.'
      : apiDepartment && !faculties.length
        ? 'No faculty records are available. You can still add a department without assigning a head.'
        : ''
    setDialog({ mode: 'form', title: config.title, fields, record, type, notice })
  }

  function askDelete(type, row) {
    if (!isAdmin) return
    const description = type === 'subject' && !isDemo
      ? `“${row.name || row.code}” will be removed from the subject catalog and from students’ subject enrollment lists.`
      : type === 'department' && !isDemo
        ? `“${row.departmentName}” can only be deleted if no faculty, students, or subjects reference it.`
      : `“${row.name || row.subject || row.student || row.code}” will be removed from the local demo data.`
    setSubjectError('')
    setDepartmentError('')
    setDialog({ mode: 'delete', title: 'Delete this record?', description, type, id: row.id })
  }

  async function submitRecord(formData) {
    if (!isAdmin || !dialog) return
    const item = Object.fromEntries(formData.entries())
    const type = dialog.type
    if (type === 'department' && !isDemo) {
      const payload = {
        departmentName: item.departmentName,
        departmentCode: item.departmentCode,
        description: item.description,
        headOfDepartment: item.headOfDepartmentId || null,
      }
      try {
        const response = await fetch(dialog.id ? `/api/departments/${dialog.id}` : '/api/departments', {
          method: dialog.id ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await readApiResponse(response)
        if (dialog.id) {
          setDepartmentRecords((current) => current.map((row) => row.id === dialog.id ? data.department : row))
          toastNotice('Department updated.')
        } else {
          setDepartmentRecords((current) => [data.department, ...current])
          toastNotice('Department added.')
        }
        setDepartmentError('')
        setDialog(null)
      } catch (error) {
        setDepartmentError(error instanceof Error ? error.message : 'Could not save the department.')
      }
      return
    }

    if (type === 'subject' && !isDemo) {
      const payload = {
        subjectName: item.subjectName,
        subjectCode: item.subjectCode,
        semester: Number(item.semester),
        departmentId: item.departmentId,
        facultyId: item.facultyId,
        credits: Number(item.credits),
      }
      try {
        const response = await fetch(dialog.id ? `/api/subjects/${dialog.id}` : '/api/subjects', {
          method: dialog.id ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await readApiResponse(response)
        if (dialog.id) {
          setSubjects((current) => current.map((row) => row.id === dialog.id ? data.subject : row))
          toastNotice('Subject updated.')
        } else {
          setSubjects((current) => [data.subject, ...current])
          toastNotice('Subject added.')
        }
        setSubjectError('')
        setDialog(null)
      } catch (error) {
        setSubjectError(error instanceof Error ? error.message : 'Could not save the subject.')
      }
      return
    }

    if (!isDemo && ['result', 'fee', 'timetable'].includes(type)) {
      const endpoints = { result: 'results', fee: 'fees', timetable: 'timetable' }
      const setters = { result: setResults, fee: setFees, timetable: setTimetable }
      const responseKeys = { result: 'result', fee: 'fee', timetable: 'timetable' }
      let payload
      if (type === 'result') {
        payload = {
          studentId: item.studentId,
          subjectId: item.subjectId,
          examType: item.examType,
          academicYear: item.academicYear,
          internalMarks: Number(item.internalMarks),
          externalMarks: Number(item.externalMarks),
          maximumMarks: Number(item.maximumMarks),
        }
      } else if (type === 'fee') {
        payload = {
          studentId: item.studentId,
          feeType: item.feeType,
          academicYear: item.academicYear,
          totalAmount: Number(item.totalAmount),
          paidAmount: Number(item.paidAmount),
          dueDate: item.dueDate,
        }
      } else {
        payload = {
          departmentId: item.departmentId,
          semester: Number(item.semester),
          subjectId: item.subjectId,
          facultyId: item.facultyId,
          day: item.day,
          startTime: item.startTime,
          endTime: item.endTime,
          classroom: item.classroom,
          division: item.division,
          academicYear: item.academicYear,
        }
      }

      try {
        const response = await fetch(`/api/${endpoints[type]}${dialog.id ? `/${dialog.id}` : ''}`, {
          method: dialog.id ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await readApiResponse(response)
        const savedRecord = data[responseKeys[type]]
        const normalizedRecord = type === 'timetable'
          ? { ...savedRecord, semester: `Semester ${savedRecord.semester}` }
          : savedRecord
        setters[type]((current) => dialog.id
          ? current.map((row) => row.id === dialog.id ? normalizedRecord : row)
          : [normalizedRecord, ...current])
        setAcademicError('')
        setDialog(null)
        toastNotice(`${formConfigs[type].label} ${dialog.id ? 'updated' : 'added'}.`)
      } catch (error) {
        setAcademicError(error instanceof Error ? error.message : `Could not save the ${formConfigs[type].label.toLowerCase()}.`)
      }
      return
    }

    const setters = { subject: setSubjects, attendance: setAttendance, exam: setExams, result: setResults, fee: setFees, timetable: setTimetable }
    const setter = setters[type]
    if (type === 'result') {
      item.internal = Number(item.internal)
      item.external = Number(item.external)
      item.max = Number(item.max)
      item.total = item.internal + item.external
    }
    if (type === 'fee') {
      item.total = Number(item.total)
      item.paid = Number(item.paid)
      item.status = item.paid >= item.total ? 'Paid' : item.paid > 0 ? 'Partial' : 'Pending'
    }
    if (type === 'subject') {
      item.credits = Number(item.credits)
      item.enrolled = Number(item.enrolled || 0)
    }
    if (type === 'attendance') item.enrollment = item.enrollment.trim()
    if (dialog.id) {
      setter((current) => current.map((row) => row.id === dialog.id ? { ...row, ...item } : row))
      toastNotice(`${formConfigs[type].label} updated in this demo.`)
    } else {
      setter((current) => [{ ...item, id: `${type}-${Date.now()}` }, ...current])
      toastNotice(`${formConfigs[type].label} added to this demo.`)
    }
    setDialog(null)
  }

  function confirmDelete() {
    if (!isAdmin || !dialog) return
    if (dialog.type === 'department' && !isDemo) {
      deleteDepartment(dialog.id)
      return
    }
    if (dialog.type === 'subject' && !isDemo) {
      deleteSubject(dialog.id)
      return
    }
    const setters = { subject: setSubjects, attendance: setAttendance, exam: setExams, result: setResults, fee: setFees, timetable: setTimetable }
    setters[dialog.type]((current) => current.filter((row) => row.id !== dialog.id))
    toastNotice('Sample record deleted.')
    setDialog(null)
  }

  async function deleteDepartment(id) {
    try {
      const response = await fetch(`/api/departments/${id}`, { method: 'DELETE' })
      await readApiResponse(response)
      setDepartmentRecords((current) => current.filter((row) => row.id !== id))
      setDepartmentError('')
      setDialog(null)
      toastNotice('Department deleted.')
    } catch (error) {
      setDepartmentError(error instanceof Error ? error.message : 'Could not delete the department.')
    }
  }

  async function deleteSubject(id) {
    try {
      const response = await fetch(`/api/subjects/${id}`, { method: 'DELETE' })
      await readApiResponse(response)
      setSubjects((current) => current.filter((row) => row.id !== id))
      setSubjectError('')
      setDialog(null)
      toastNotice('Subject deleted.')
    } catch (error) {
      setSubjectError(error instanceof Error ? error.message : 'Could not delete the subject.')
    }
  }

  const sectionsTitle = navigation.find((item) => item.id === section)?.label || 'Overview'
  const searchPlaceholder = section === 'students' ? 'Search students…' : section === 'departments' ? 'Search departments…' : section === 'subjects' ? 'Search subjects…' : section === 'attendance' ? 'Search attendance…' : section === 'exams' ? 'Search results…' : section === 'fees' ? 'Search fee records…' : 'Search timetable…'
  const studentView = !isAdmin
  const missingStudentSubjectProfile = !isDemo && studentView && (!student?.departmentId || !student?.semester)
  const missingSubjectProfileMessage = !student?.departmentId && !student?.semester
    ? 'Your department and current semester are not set on your student profile.'
    : !student?.departmentId
      ? 'Your department is not set on your student profile.'
      : 'Your current semester is not set on your student profile.'

  return (
    <main className="univ-shell">
      <aside className={`univ-sidebar${menuOpen ? ' open' : ''}`}>
        <a className="univ-brand" href="#overview" onClick={(event) => { event.preventDefault(); setSection('dashboard'); setMenuOpen(false) }}>
          <span className="univ-brand-mark"><i /><i /><i /></span><span>Northstar <small>UNIVERSITY</small></span>
        </a>
        <div className="univ-workspace"><span className="workspace-dot" /> Academic workspace <span>⌄</span></div>
        <p className="nav-caption">{studentView ? 'STUDENT MENU' : 'CAMPUS MANAGEMENT'}</p>
        <nav className="univ-navigation" aria-label="University sections">
          {navigation.map((item) => (
            <button type="button" key={item.id} className={`univ-nav-item${section === item.id ? ' active' : ''}`} onClick={() => { setSection(item.id); setMenuOpen(false); setQuery('') }}>
              <Icon>{item.icon}</Icon><span>{item.label}</span>{section === item.id && <i className="nav-active-mark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span>✦</span><strong>Need a hand?</strong><small>Visit the student support center.</small><button type="button" onClick={() => toastNotice('Support center is part of this UI preview.')}>Get support <b>→</b></button></div>
          <button className="univ-user" type="button" onClick={() => setSection(studentView ? 'profile' : 'students')}>
            <Avatar name={studentName} small /><span><strong>{studentName}</strong><small>{isDemo ? 'Demo student' : isAdmin ? 'Administrator' : 'Student account'}</small></span><i>•••</i>
          </button>
          <button className="univ-sign-out" type="button" onClick={onSignOut} disabled={busy}><span aria-hidden="true">↪</span>{busy ? 'Signing out…' : isDemo ? 'Exit demo' : 'Sign out'}</button>
        </div>
      </aside>

      <section className="univ-main">
        <header className="univ-topbar">
          <button className="univ-menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>☰</button>
          <div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{sectionsTitle}</strong></div>
          <div className="topbar-actions"><span className="preview-chip"><i /> {isDemo ? 'DEMO MODE' : isAdmin ? 'ADMINISTRATOR' : 'STUDENT VIEW'}</span><button className="topbar-bell" type="button" aria-label="Notifications" onClick={() => toastNotice('You’re all caught up.')}>♧<i /></button><button className="topbar-profile" type="button" onClick={() => setSection(studentView ? 'profile' : 'students')}><Avatar name={studentName} small /><span>{studentName}</span><b>⌄</b></button></div>
        </header>

        <div className="univ-page">
          {(isDemo || studentView) && <div className={`sample-banner${studentView ? ' student-banner' : ''}`}><span>✦</span><div><strong>{isDemo ? 'Demo workspace' : 'Sample academic data'}</strong><small>{isDemo ? 'Explore freely. Changes stay in this temporary demo and never reach a database.' : 'Subject availability is live; attendance, results, fees and timetable entries marked DEMO are sample data.'}</small></div></div>}

          <div className="page-title-row">
            <div><p className="univ-kicker">{studentView ? 'YOUR CAMPUS' : 'ACADEMIC SERVICES'}</p><h1>{section === 'dashboard' ? `Welcome back, ${studentName.split(/\s+/)[0]}` : sectionsTitle}</h1><p>{pageDescription(section, studentView)}</p></div>
            <div className="page-title-actions">{isAdmin && section === 'departments' && <button className="button primary" onClick={() => openAdd('department')} type="button" disabled={departmentLoading}><b>＋</b> Add department</button>}{isAdmin && section === 'subjects' && <button className="button primary" onClick={() => openAdd('subject')} type="button" disabled={subjectLoading}><b>＋</b> Add subject</button>}{isAdmin && section === 'exams' && <button className="button primary" onClick={() => openAdd('result')} type="button"><b>＋</b> Add result</button>}{isAdmin && section === 'fees' && <button className="button primary" onClick={() => openAdd('fee')} type="button"><b>＋</b> Add fee record</button>}{isAdmin && section === 'timetable' && <button className="button primary" onClick={() => openAdd('timetable')} type="button"><b>＋</b> Add lecture</button>}</div>
          </div>

          {section !== 'dashboard' && section !== 'profile' && !(section === 'attendance' && !isDemo) && (
            <div className="univ-toolbar">
              <label className="search-box"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={searchPlaceholder} /></label>
              {(['exams', 'fees', 'timetable'].includes(section) || (section === 'subjects' && isAdmin)) && <select value={semesterFilter} onChange={(event) => setSemesterFilter(event.target.value)} aria-label="Filter by semester"><option>All semesters</option>{(section === 'subjects' ? subjectSemesters : semesters).map((semester) => <option key={semester}>{semester}</option>)}</select>}
              {section === 'subjects' && isAdmin && <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} aria-label="Filter by department"><option>All departments</option>{subjectDepartments.map((department) => <option key={department}>{department}</option>)}</select>}
              {['attendance', 'exams'].includes(section) && <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Filter by subject"><option>All subjects</option>{subjectNames.map((subject) => <option key={subject}>{subject}</option>)}</select>}
              {section === 'attendance' && <label className="date-filter"><span>On date</span><input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>}
              {section === 'timetable' && <select value={dayFilter} onChange={(event) => setDayFilter(event.target.value)} aria-label="Filter by day"><option>All days</option>{weekDays.map((day) => <option key={day}>{day}</option>)}</select>}
              {section === 'timetable' && <select value={divisionFilter} onChange={(event) => setDivisionFilter(event.target.value)} aria-label="Filter by division"><option>All divisions</option>{['A', 'B', 'C'].map((division) => <option key={division}>{division}</option>)}</select>}
            </div>
          )}

          {section === 'dashboard' && (isAdmin
            ? <AdminDashboard students={students} subjects={subjects} fees={fees} results={results} exams={exams} timetable={timetable} attendance={attendance} onNavigate={setSection} />
            : <StudentDashboard student={myStudentRecord} studentName={studentName} subjects={mySubjects} attendance={myAttendance} results={myResults} fees={myFees} timetable={myTimetable} onNavigate={setSection} />)}

          {section === 'students' && isAdmin && (
            <section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">PEOPLE & RECORDS</p><h3>Student directory</h3></div><span className="record-count">{nameFiltered(students, 'name', 'enrollment', 'email', 'department').length} students</span></div>
              <DataTable columns={[
                { label: 'Student', render: (row) => <div className="student-cell"><Avatar name={row.name} small /><span><strong>{row.name}</strong><small>{row.enrollment}</small></span></div> },
                { label: 'Contact', render: (row) => <div><strong className="table-main">{row.email}</strong><small className="table-sub">{row.phone}</small></div> },
                { label: 'Department', key: 'department' },
                { label: 'Semester / division', render: (row) => `${row.semester} · ${row.division}` },
                { label: 'Academic year', key: 'year' },
                { label: 'Admission date', key: 'admission' },
                { label: 'Profile', render: (row) => <button className="text-button" type="button" onClick={() => setDialog({ mode: 'view', title: row.name, record: row })}>View details →</button> },
              ]} rows={nameFiltered(students, 'name', 'enrollment', 'email', 'department')} />
            </section>
          )}

          {section === 'departments' && isAdmin && <section className="univ-card module-card">{departmentError && <p className="form-message error" role="alert">{departmentError}</p>}{departmentLoading ? <p className="muted-copy" role="status">Loading departments…</p> : <><div className="card-heading"><div><p className="univ-kicker">CAMPUS ORGANIZATION</p><h3>Departments</h3></div><span className="record-count">{departmentsFiltered.length} departments</span></div><DataTable columns={[
            { label: 'Department name', key: 'departmentName' },
            { label: 'Department code', key: 'departmentCode' },
            { label: 'Description', render: (row) => row.description || '—' },
            { label: 'Head of department', render: (row) => row.headOfDepartment?.facultyName || '—' },
            { label: 'Actions', render: (row) => <RowActions onView={() => setDialog({ mode: 'view', title: row.departmentName, record: { ...row, headOfDepartment: row.headOfDepartment?.facultyName || '—' } })} onEdit={() => openEdit('department', row)} onDelete={() => askDelete('department', row)} /> },
          ]} rows={departmentsFiltered} emptyText="No departments have been added yet." /></>}</section>}

          {section === 'profile' && studentView && <StudentProfile student={myStudentRecord} subjects={mySubjects} attendance={myAttendance} />}

          {section === 'subjects' && <section className="univ-card module-card">{subjectError && <p className="form-message error" role="alert">{subjectError}</p>}{subjectLoading ? <p className="muted-copy" role="status">Loading subjects…</p> : missingStudentSubjectProfile ? <div className="univ-empty" role="status"><span>ⓘ</span><strong>Subject list unavailable</strong><small>{missingSubjectProfileMessage} Contact student services to update your profile.</small></div> : <><div className="card-heading"><div><p className="univ-kicker">{studentView ? 'YOUR DEPARTMENT & SEMESTER' : 'COURSE CATALOG'}</p><h3>{studentView ? 'Available subjects' : 'Subject catalog'}</h3></div><span className="record-count">{(studentView ? mySubjectsFiltered : subjectsFiltered).length} subjects</span></div><DataTable columns={subjectRecordColumns} rows={studentView ? mySubjectsFiltered : subjectsFiltered} /></>}</section>}

          {section === 'attendance' && (isDemo
            ? <StudentAttendance records={myAttendanceFiltered} subjects={mySubjects} />
            : <AttendanceManagement isAdmin={isAdmin} student={student} subjects={subjects} departments={departmentRecords} onToast={toastNotice} />)}

          {section === 'exams' && (isDemo
            ? <StudentResults results={myResultsFiltered} exams={exams.filter((row) => row.semester === myStudentRecord.semester)} onView={(row) => setDialog({ mode: 'view', title: `${row.subject} result`, record: row })} />
            : <ResultsManagement isAdmin={isAdmin} results={studentView ? myResultsFiltered : resultsFiltered} loading={academicLoading} error={academicError} onEdit={(row) => openEdit('result', row)} />)}

          {section === 'fees' && (isDemo
            ? <StudentFees fees={myFeesFiltered} onReceipt={(row) => downloadReceipt(row)} onViewReceipt={(row) => setDialog({ mode: 'view', title: 'Sample fee receipt', record: { ...row, balance: money(Math.max(0, row.total - row.paid)), receiptNote: 'Sample receipt · not a payment confirmation' } })} />
            : <FeesManagement isAdmin={isAdmin} fees={studentView ? myFeesFiltered : feesFiltered} loading={academicLoading} error={academicError} onEdit={(row) => openEdit('fee', row)} />)}

          {section === 'timetable' && <TimetableModule records={studentView ? myTimetableFiltered : timetableFiltered} isAdmin={isAdmin} isSampleMode={isDemo} loading={academicLoading && !isDemo} error={academicError} view={timetableView} day={dayFilter} setView={setTimetableView} onEdit={(row) => openEdit('timetable', row)} onDelete={isDemo ? (row) => askDelete('timetable', row) : undefined} />}
        </div>
        <footer className="univ-footer"><span>© 2026 Northstar University</span><span>Academic portal <i /> {isDemo ? 'Demo data' : 'Student view'}</span></footer>
      </section>
      <Modal dialog={dialog} onClose={() => { setDialog(null); setSubjectError(''); setDepartmentError(''); setAcademicError('') }} onSubmit={submitRecord} onDelete={confirmDelete} error={dialog?.type === 'subject' ? subjectError : dialog?.type === 'department' ? departmentError : ['result', 'fee', 'timetable'].includes(dialog?.type) ? academicError : ''} />
      {toast && <div className="univ-toast" role="status"><span>✓</span>{toast}</div>}
    </main>
  )

  function downloadReceipt(row) {
    const content = `NORTHSTAR UNIVERSITY\nSTUDENT FEE RECEIPT\n\nStudent: ${row.student}\nEnrollment: ${row.enrollment}\nSemester: ${row.semester}\nTotal fees: ${money(row.total)}\nAmount paid: ${money(row.paid)}\nBalance: ${money(Math.max(0, row.total - row.paid))}\nPayment date: ${row.paymentDate}\nStatus: ${row.status}\n\nSample receipt — not a payment confirmation.`
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `sample-receipt-${row.enrollment}.txt`
    link.click()
    URL.revokeObjectURL(url)
    toastNotice('Sample receipt downloaded.')
  }
}

const formConfigs = {
  subject: { label: 'Subject', title: 'Add a subject', fields: subjectFields, defaults: { semester: 'Semester 4', department: 'Computer Science', credits: 3, enrolled: 0 } },
  department: { label: 'Department', title: 'Add a department', fields: departmentApiFields },
  attendance: { label: 'Attendance', title: 'Mark attendance', fields: attendanceFields, defaults: { date: new Date().toISOString().slice(0, 10), status: 'Present' } },
  exam: { label: 'Examination', title: 'Add examination', fields: examFields, defaults: { semester: 'Semester 4', status: 'Upcoming' } },
  result: { label: 'Result', title: 'Enter marks', fields: resultFields, defaults: { semester: 'Semester 4', internal: 0, external: 0, max: 100, grade: 'A', status: 'Published' } },
  fee: { label: 'Fee record', title: 'Add fee record', fields: feeFields, defaults: { semester: 'Semester 4', total: 0, paid: 0, paymentDate: new Date().toISOString().slice(0, 10) } },
  timetable: { label: 'Lecture', title: 'Add lecture', fields: timetableFields, defaults: { day: 'Monday', semester: 'Semester 4', division: 'A' } },
}

function getSubjectApiFields(faculties, departments) {
  return subjectApiFields.map((field) => {
    if (field.name === 'facultyId') {
      return {
        ...field,
        options: faculties.map((faculty) => ({
          value: faculty.id,
          label: `${faculty.facultyName} · ${faculty.designation}`,
        })),
      }
    }
    if (field.name === 'departmentId') {
      return {
        ...field,
        options: departments.map((department) => ({
          value: department.id,
          label: `${department.departmentName} (${department.departmentCode})`,
        })),
      }
    }
    return field
  })
}

function getDepartmentApiFields(faculties) {
  const headOptions = [
    { value: '', label: 'No head assigned' },
    ...faculties.map((faculty) => ({
      value: faculty.id,
      label: `${faculty.facultyName} · ${faculty.designation}`,
    })),
  ]
  return departmentApiFields.map((field) => (
    field.name === 'headOfDepartmentId' ? { ...field, options: headOptions } : field
  ))
}

function RowActions({ onView, onEdit, onDelete }) {
  return <div className="row-actions"><button type="button" onClick={onView} aria-label="View details">↗</button><button type="button" onClick={onEdit} aria-label="Edit record">✎</button><button type="button" onClick={onDelete} aria-label="Delete record">×</button></div>
}

function pageDescription(section, isStudent) {
  const descriptions = {
    dashboard: isStudent ? 'A quick view of your courses and campus life.' : 'A clear view of what’s happening across your campus.',
    students: 'Student records, enrollment details, and academic information.',
    departments: 'Organize academic departments and assign department heads.',
    profile: 'Your personal and academic information in one place.',
    attendance: 'Review daily presence and attendance trends.',
    subjects: 'Explore courses, faculty assignments, and enrollment.',
    exams: 'Examination schedules, marks, and published results.',
    fees: 'Fee balances, payments, and sample receipts.',
    timetable: 'Your lectures and weekly academic schedule.',
  }
  return descriptions[section] || ''
}

function AdminDashboard({ students, subjects, fees, results, exams, timetable, attendance, onNavigate }) {
  const totalPending = fees.reduce((sum, item) => sum + item.total - item.paid, 0)
  return (
    <div className="dashboard-stack">
      <div className="metric-grid">
        <MetricCard label="Total students" value={students.length.toLocaleString()} note="+8.4% this semester" icon="♙" />
        <MetricCard label="Active subjects" value={subjects.length} note="Across 3 departments" icon="▤" tone="blue" />
        <MetricCard label="Average attendance" value="92.4%" note="Up 2.1% this month" icon="◷" tone="green" />
        <MetricCard label="Fees pending" value={money(totalPending)} note={`${fees.filter((item) => item.paid < item.total).length} records need attention`} icon="$" tone="gold" />
      </div>
      <div className="dashboard-columns">
        <BarChart title="Attendance overview" data={[{ label: 'Aug', value: 83, suffix: '%' }, { label: 'Sep', value: 88, suffix: '%' }, { label: 'Oct', value: 85, suffix: '%' }, { label: 'Nov', value: 92, suffix: '%' }, { label: 'Dec', value: 94, suffix: '%' }]} />
        <section className="univ-card enrollment-card"><div className="card-heading"><div><p className="univ-kicker">CAMPUS GROWTH</p><h3>Student enrollment</h3></div><span className="trend-tag">↗ 12%</span></div><div className="enrollment-total"><strong>1,284</strong><small>students enrolled this year</small></div><div className="enrollment-bars">{[{ label: 'CS', value: 82 }, { label: 'BA', value: 63 }, { label: 'DS', value: 48 }, { label: 'ENG', value: 31 }].map((item) => <div key={item.label}><span>{item.label}</span><i><b style={{ width: `${item.value}%` }} /></i><small>{item.value * 4}</small></div>)}</div></section>
      </div>
      <div className="dashboard-columns lower">
        <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">CAMPUS PULSE</p><h3>Recent activity</h3></div><button className="text-button" type="button" onClick={() => onNavigate('attendance')}>View all →</button></div><div className="activity-list">{sampleActivities.map((activity) => <div className="activity-item" key={activity.title}><span>{activity.icon}</span><div><strong>{activity.title}</strong><small>{activity.detail}</small></div><time>{activity.time}</time></div>)}</div></section>
        <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">UP NEXT</p><h3>Upcoming examinations</h3></div><button className="text-button" type="button" onClick={() => onNavigate('exams')}>All exams →</button></div><div className="compact-list">{exams.filter((exam) => exam.status === 'Upcoming').slice(0, 3).map((exam) => <div className="compact-item" key={exam.id}><span className="calendar-date"><b>{new Date(`${exam.date}T12:00:00`).getDate()}</b><small>{new Date(`${exam.date}T12:00:00`).toLocaleString('en-US', { month: 'short' }).toUpperCase()}</small></span><div><strong>{exam.name}</strong><small>{exam.code} · {exam.semester}</small></div><StatusBadge>{exam.status}</StatusBadge></div>)}</div></section>
      </div>
      <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">TODAY ON CAMPUS</p><h3>Today’s timetable</h3></div><button className="text-button" type="button" onClick={() => onNavigate('timetable')}>Full timetable →</button></div><div className="today-list">{timetable.slice(0, 3).map((item) => <div className="today-item" key={item.id}><time>{item.start}<small>{item.end}</small></time><span className="timeline-pin" /><div><strong>{item.subject}</strong><small>{item.code} · {item.room} · {item.faculty}</small></div><StatusBadge>{item.day}</StatusBadge></div>)}</div></section>
      <p className="data-footnote">Sample data for interface preview · no student records have been changed.</p>
      <span className="sr-only">{results.length} sample results and {attendance.length} attendance records</span>
    </div>
  )
}

function StudentDashboard({ student, studentName, subjects, attendance, results, fees, timetable, onNavigate }) {
  const feeBalance = fees.reduce((sum, row) => sum + row.total - row.paid, 0)
  const classesAttended = attendance.filter((row) => row.status === 'Present').length
  const attendanceRate = attendance.length ? Math.round(classesAttended / attendance.length * 100) : 0
  return (
    <div className="dashboard-stack">
      <div className="student-welcome-card"><div><p className="univ-kicker">YOUR STUDENT PROFILE</p><h2>{studentName}</h2><p>{student.enrollment} · {student.department} · {student.semester}</p></div><Avatar name={studentName} /></div>
      <div className="metric-grid student-metrics">
        <MetricCard label="Attendance" value={`${attendanceRate}%`} note={`${classesAttended} of ${attendance.length} logged classes`} icon="◷" tone="green" />
        <MetricCard label="Enrolled subjects" value={subjects.length} note="This semester" icon="▤" tone="blue" />
        <MetricCard label="Current average" value={`${completionRateOf(results)}%`} note="Across published results" icon="▧" />
        <MetricCard label="Fee balance" value={money(feeBalance)} note={feeBalance ? 'Payment due this semester' : 'No balance due'} icon="$" tone="gold" />
      </div>
      <div className="dashboard-columns">
        <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">YOUR LEARNING</p><h3>My subjects</h3></div><button className="text-button" type="button" onClick={() => onNavigate('subjects')}>View subjects →</button></div><div className="student-subject-list">{subjects.map((subject) => <div className="student-subject" key={subject.id}><span className="subject-mark">{subject.code.slice(0, 2)}</span><div><strong>{subject.name}</strong><small>{subject.code} · {subject.faculty}</small></div><span>{subject.credits} credits</span></div>)}</div></section>
        <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">ATTENDANCE</p><h3>Keeping a good pace</h3></div><button className="text-button" type="button" onClick={() => onNavigate('attendance')}>Details →</button></div><div className="attendance-score"><div className="donut" style={{ background: `conic-gradient(#6caa91 0 ${attendanceRate}%, #edf4ef ${attendanceRate}%)` }}><span>{attendanceRate}<small>%</small></span></div><div><strong>{attendanceRate >= 85 ? 'Great attendance!' : 'Attendance summary'}</strong><p>{classesAttended} of {attendance.length} recorded classes attended.</p><small>Based on sample attendance records</small></div></div></section>
      </div>
      <div className="dashboard-columns lower">
        <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">RECENT RESULTS</p><h3>Academic performance</h3></div><button className="text-button" type="button" onClick={() => onNavigate('exams')}>All results →</button></div><div className="compact-list">{results.slice(0, 3).map((row) => <div className="compact-item" key={row.id}><span className="grade-pill">{row.grade}</span><div><strong>{row.subject}</strong><small>{row.code} · {row.total}/{row.max} marks</small></div><StatusBadge>{row.status}</StatusBadge></div>)}</div></section>
        <section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">YOUR WEEK</p><h3>Next classes</h3></div><button className="text-button" type="button" onClick={() => onNavigate('timetable')}>Timetable →</button></div><div className="compact-list">{timetable.slice(0, 3).map((row) => <div className="compact-item" key={row.id}><span className="calendar-date"><b>{row.start}</b><small>{row.day.slice(0, 3).toUpperCase()}</small></span><div><strong>{row.subject}</strong><small>{row.code} · {row.room}</small></div></div>)}</div></section>
      </div>
      <p className="data-footnote">Academic summaries use illustrative sample data until student services are connected.</p>
      <span className="sr-only">{attendance.length} sample attendance records</span>
    </div>
  )
}

function StudentProfile({ student, subjects, attendance }) {
  return <div className="student-profile-layout"><section className="univ-card personal-profile"><div className="profile-cover-band" /><div className="personal-profile-body"><Avatar name={student.name} /><p className="univ-kicker">STUDENT PROFILE · SAMPLE DETAILS</p><h2>{student.name}</h2><p className="profile-enrollment">{student.enrollment}</p><dl className="detail-list"><div><dt>Email address</dt><dd>{student.email}</dd></div><div><dt>Phone number</dt><dd>{student.phone}</dd></div><div><dt>Department</dt><dd>{student.department}</dd></div><div><dt>Semester / division</dt><dd>{student.semester} · {student.division}</dd></div><div><dt>Academic year</dt><dd>{student.year}</dd></div><div><dt>Admission date</dt><dd>{student.admission}</dd></div></dl></div></section><aside className="profile-side-cards"><section className="univ-card"><p className="univ-kicker">CURRENT LOAD</p><h3>{subjects.length} subjects</h3><p className="muted-copy">Assigned for this semester.</p>{subjects.map((row) => <div className="mini-line" key={row.id}><span>{row.code}</span><strong>{row.name}</strong></div>)}</section><section className="univ-card"><p className="univ-kicker">RECENT ATTENDANCE</p><h3>{attendance.filter((row) => row.status === 'Present').length} classes attended</h3><p className="muted-copy">Illustrative attendance for your profile.</p></section></aside></div>
}

function _AttendanceDashboard({ records, attendance, present, absent, leave }) {
  const subjectStats = sampleSubjects.map((subject) => ({ ...subject, rate: 88 + (subject.credits * 2) }))
  return <div className="dashboard-stack"><div className="metric-grid"><MetricCard label="Overall attendance" value="92.4%" note="Campus average" icon="◷" tone="green" /><MetricCard label="Present today" value={present} note="Recorded in sample dataset" icon="✓" tone="blue" /><MetricCard label="Absent today" value={absent} note="Follow-up may be needed" icon="×" tone="gold" /><MetricCard label="On leave" value={leave} note="Approved leave entries" icon="↗" /></div><div className="dashboard-columns"><BarChart title="Monthly attendance" data={[{ label: 'Jul', value: 86, suffix: '%' }, { label: 'Aug', value: 91, suffix: '%' }, { label: 'Sep', value: 88, suffix: '%' }, { label: 'Oct', value: 94, suffix: '%' }, { label: 'Nov', value: 92, suffix: '%' }, { label: 'Dec', value: 96, suffix: '%' }]} /><section className="univ-card"><div className="card-heading"><div><p className="univ-kicker">BY COURSE</p><h3>Subject-wise attendance</h3></div></div><div className="subject-attendance">{subjectStats.map((subject) => <div key={subject.code}><span><strong>{subject.code}</strong><small>{subject.name}</small></span><div className="mini-progress"><i style={{ width: `${subject.rate}%` }} /></div><b>{subject.rate}%</b></div>)}</div></section></div><section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">DAILY LOG</p><h3>Attendance history</h3></div><span className="record-count">{attendance.length} sample records</span></div><DataTable columns={[{ label: 'Date', key: 'date' }, { label: 'Student', render: (row) => <div><strong className="table-main">{row.student}</strong><small className="table-sub">{row.enrollment}</small></div> }, { label: 'Subject', key: 'subject' }, { label: 'Code', key: 'code' }, { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> }]} rows={records} /></section></div>
}

function AttendanceManagement({ isAdmin, student, subjects, departments, onToast }) {
  const [departmentId, setDepartmentId] = useState('')
  const [semester, setSemester] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [date, setDate] = useState(currentDate)
  const [roster, setRoster] = useState([])
  const [records, setRecords] = useState([])
  const [statusByStudent, setStatusByStudent] = useState({})
  const [summary, setSummary] = useState({ totalClasses: 0, presentClasses: 0, absentClasses: 0, leaveClasses: 0, attendancePercentage: 0, subjectWise: [] })
  const [loading, setLoading] = useState(!isAdmin)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const attendanceStatuses = ['Present', 'Absent', 'Leave']
  const departmentSubjects = subjects.filter((subject) => subject.departmentId === departmentId)
  const semesters = [...new Set(departmentSubjects.map((subject) => String(subject.semester).match(/\d+/)?.[0]).filter(Boolean))]
  const selectedSubjects = departmentSubjects.filter((subject) => String(subject.semester).match(/\d+/)?.[0] === semester)
  const hasSelection = Boolean(departmentId && semester && subjectId && date)

  useEffect(() => {
    const controller = new AbortController()

    async function loadStudentAttendance() {
      try {
        const [attendanceResponse, summaryResponse] = await Promise.all([
          fetch('/api/attendance', { signal: controller.signal }),
          fetch('/api/attendance/summary', { signal: controller.signal }),
        ])
        const [attendanceData, summaryData] = await Promise.all([
          readApiResponse(attendanceResponse),
          readApiResponse(summaryResponse),
        ])
        if (controller.signal.aborted) return
        setRecords(Array.isArray(attendanceData.attendance) ? attendanceData.attendance : [])
        setSummary(summaryData)
      } catch (requestError) {
        if (!controller.signal.aborted) setError(requestError instanceof Error ? requestError.message : 'Could not load attendance.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    async function loadAdministratorAttendance() {
      if (!hasSelection) return
      const filters = new URLSearchParams({ departmentId, semester, subjectId, date }).toString()
      try {
        const [rosterResponse, attendanceResponse, summaryResponse] = await Promise.all([
          fetch(`/api/attendance/roster?${filters}`, { signal: controller.signal }),
          fetch(`/api/attendance?${filters}`, { signal: controller.signal }),
          fetch(`/api/attendance/summary?${filters}`, { signal: controller.signal }),
        ])
        const [rosterData, attendanceData, summaryData] = await Promise.all([
          readApiResponse(rosterResponse),
          readApiResponse(attendanceResponse),
          readApiResponse(summaryResponse),
        ])
        if (controller.signal.aborted) return
        const nextRoster = Array.isArray(rosterData.students) ? rosterData.students : []
        const nextRecords = Array.isArray(attendanceData.attendance) ? attendanceData.attendance : []
        const recordByStudent = new Map(nextRecords.map((record) => [record.studentId, record]))
        setRoster(nextRoster)
        setRecords(nextRecords)
        setSummary(summaryData)
        setStatusByStudent(Object.fromEntries(nextRoster.map((item) => [item.id, recordByStudent.get(item.id)?.status || ''])))
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setRoster([])
          setRecords([])
          setError(requestError instanceof Error ? requestError.message : 'Could not load the attendance roster.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    if (isAdmin) loadAdministratorAttendance()
    else loadStudentAttendance()
    return () => controller.abort()
  }, [isAdmin, student?.enrollmentId, departmentId, semester, subjectId, date, hasSelection, reload])

  function changeDepartment(value) {
    setDepartmentId(value)
    setSemester('')
    setSubjectId('')
    setRoster([])
    setRecords([])
    setStatusByStudent({})
    setError('')
    setLoading(false)
  }

  function changeSemester(value) {
    setSemester(value)
    setSubjectId('')
    setRoster([])
    setRecords([])
    setStatusByStudent({})
    setError('')
    setLoading(false)
  }

  async function saveAttendance() {
    const existingByStudent = new Map(records.map((record) => [record.studentId, record]))
    const additions = roster
      .filter((item) => statusByStudent[item.id] && !existingByStudent.has(item.id))
      .map((item) => ({ studentId: item.id, status: statusByStudent[item.id] }))
    const updates = roster
      .map((item) => ({ item, existing: existingByStudent.get(item.id) }))
      .filter(({ item, existing }) => existing && statusByStudent[item.id] && statusByStudent[item.id] !== existing.status)

    if (!additions.length && !updates.length) {
      setError('Select a status for at least one student or change an existing status.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (additions.length) {
        const response = await fetch('/api/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subjectId, date, records: additions }),
        })
        await readApiResponse(response)
      }
      for (const { item, existing } of updates) {
        const response = await fetch(`/api/attendance/${existing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: statusByStudent[item.id] }),
        })
        await readApiResponse(response)
      }
      onToast('Attendance saved.')
      setReload((value) => value + 1)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save attendance.')
      setReload((value) => value + 1)
    } finally {
      setSaving(false)
    }
  }

  const historyColumns = [
    { label: 'Date', key: 'date' },
    { label: 'Student', render: (row) => <div><strong className="table-main">{row.studentName}</strong><small className="table-sub">{row.enrollmentId}</small></div> },
    { label: 'Subject', key: 'subjectName' },
    { label: 'Code', key: 'subjectCode' },
    { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> },
    { label: 'Remarks', render: (row) => row.remarks || '—' },
  ]

  if (!isAdmin) {
    return (
      <div className="dashboard-stack">
        {error && <p className="form-message error" role="alert">{error}</p>}
        {loading ? <p className="muted-copy" role="status">Loading your attendance…</p> : (
          <>
            <div className="metric-grid">
              <MetricCard label="Attendance rate" value={`${summary.attendancePercentage || 0}%`} note="Present classes / total classes" icon="◷" tone="green" />
              <MetricCard label="Total classes" value={summary.totalClasses || 0} note="Present, absent, and leave" icon="▤" tone="blue" />
              <MetricCard label="Present" value={summary.presentClasses || 0} note="Classes attended" icon="✓" tone="green" />
              <MetricCard label="Absent" value={summary.absentClasses || 0} note="Classes missed" icon="×" tone="gold" />
              <MetricCard label="On leave" value={summary.leaveClasses || 0} note="Leave is not counted present" icon="↗" />
            </div>
            <div className="dashboard-columns">
              <section className="univ-card">
                <p className="univ-kicker">SUBJECT SUMMARY</p>
                <h3>Attendance by subject</h3>
                {summary.subjectWise?.length ? <div className="subject-attendance">{summary.subjectWise.map((subject) => <div key={subject.subjectId}><span><strong>{subject.subjectCode}</strong><small>{subject.subjectName} · {subject.presentClasses}/{subject.totalClasses} present</small></span><div className="mini-progress"><i style={{ width: `${subject.attendancePercentage}%` }} /></div><b>{Math.round(subject.attendancePercentage)}%</b></div>)}</div> : <p className="muted-copy">No attendance records are available yet.</p>}
              </section>
            </div>
            <section className="univ-card module-card">
              <div className="card-heading"><div><p className="univ-kicker">YOUR RECORD</p><h3>Date-wise attendance history</h3></div><span className="record-count">{records.length} classes</span></div>
              <DataTable columns={[{ label: 'Date', key: 'date' }, { label: 'Subject', key: 'subjectName' }, { label: 'Code', key: 'subjectCode' }, { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> }, { label: 'Remarks', render: (row) => row.remarks || '—' }]} rows={records} emptyText="No attendance records are available yet." />
            </section>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="dashboard-stack">
      {error && <p className="form-message error" role="alert">{error}</p>}
      <div className="metric-grid">
        <MetricCard label="Attendance rate" value={`${summary.attendancePercentage || 0}%`} note="Present classes / total classes" icon="◷" tone="green" />
        <MetricCard label="Total classes" value={summary.totalClasses || 0} note="Selected date and filters" icon="▤" tone="blue" />
        <MetricCard label="Present" value={summary.presentClasses || 0} note="Classes attended" icon="✓" tone="green" />
        <MetricCard label="Absent" value={summary.absentClasses || 0} note="Classes missed" icon="×" tone="gold" />
        <MetricCard label="On leave" value={summary.leaveClasses || 0} note="Not counted present" icon="↗" />
      </div>
      <section className="univ-card module-card">
        <div className="card-heading"><div><p className="univ-kicker">MARK & EDIT</p><h3>Attendance roster</h3></div></div>
        <div className="univ-toolbar attendance-filters">
          <label><span className="sr-only">Select department</span><select value={departmentId} onChange={(event) => changeDepartment(event.target.value)} aria-label="Select department"><option value="">Select department</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.departmentName} ({item.departmentCode})</option>)}</select></label>
          <label><span className="sr-only">Select semester</span><select value={semester} onChange={(event) => changeSemester(event.target.value)} aria-label="Select semester" disabled={!departmentId}><option value="">Select semester</option>{semesters.map((item) => <option key={item} value={item}>Semester {item}</option>)}</select></label>
          <label><span className="sr-only">Select subject</span><select value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setRoster([]); setRecords([]); setError(''); setLoading(true) }} aria-label="Select subject" disabled={!semester}><option value="">Select subject</option>{selectedSubjects.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}</select></label>
          <label className="date-filter"><span>Date</span><input type="date" value={date} onChange={(event) => { setDate(event.target.value); setLoading(true) }} /></label>
        </div>
        {loading && hasSelection ? <p className="muted-copy" role="status">Loading students and attendance…</p> : !hasSelection ? <p className="muted-copy">Select a department, semester, subject, and date to load the student roster.</p> : !roster.length ? <div className="univ-empty"><span>⌕</span><strong>No students found</strong><small>No students match the selected department and semester.</small></div> : (
          <>
            <div className="univ-table-wrap">
              <table className="univ-table">
                <thead><tr><th>Student</th><th>Enrollment number</th><th>Attendance status</th></tr></thead>
                <tbody>{roster.map((item) => <tr key={item.id}><td><strong className="table-main">{item.fullName}</strong></td><td>{item.enrollmentId}</td><td><select className="attendance-status-select" aria-label={`Attendance status for ${item.fullName}`} value={statusByStudent[item.id] || ''} onChange={(event) => setStatusByStudent((current) => ({ ...current, [item.id]: event.target.value }))}><option value="">Select status</option>{attendanceStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></td></tr>)}</tbody>
              </table>
            </div>
            <div className="modal-actions"><button className="button primary" type="button" onClick={saveAttendance} disabled={saving}>{saving ? 'Saving…' : 'Save attendance'}</button></div>
          </>
        )}
      </section>
      <section className="univ-card module-card">
        <div className="card-heading"><div><p className="univ-kicker">REPORTS</p><h3>Attendance history</h3></div><span className="record-count">{records.length} records</span></div>
        <DataTable columns={historyColumns} rows={records} emptyText={hasSelection ? 'No records for the selected filters.' : 'Select attendance filters to view history.'} />
      </section>
    </div>
  )
}

function StudentAttendance({ records, subjects }) {
  const attended = records.filter((row) => row.status === 'Present').length
  const absent = records.filter((row) => row.status === 'Absent').length
  const leave = records.filter((row) => row.status === 'Leave').length
  const rate = records.length ? Math.round(attended / records.length * 100) : 0
  const subjectSummary = subjects.map((subject) => {
    const courseRecords = records.filter((row) => row.code === subject.code)
    const courseRate = courseRecords.length
      ? Math.round(courseRecords.filter((row) => row.status === 'Present').length / courseRecords.length * 100)
      : 0
    return { ...subject, rate: courseRate }
  })
  return <div className="dashboard-stack"><div className="metric-grid"><MetricCard label="Attendance rate" value={`${rate}%`} note="From recorded sample classes" icon="◷" tone="green" /><MetricCard label="Classes attended" value={attended} note="Present records" icon="✓" tone="blue" /><MetricCard label="Absent" value={absent} note="Recorded absences" icon="×" tone="gold" /><MetricCard label="On leave" value={leave} note="Recorded leave entries" icon="↗" /></div><div className="dashboard-columns"><BarChart title="Your monthly attendance" data={[{ label: 'Aug', value: 89, suffix: '%' }, { label: 'Sep', value: 93, suffix: '%' }, { label: 'Oct', value: 91, suffix: '%' }, { label: 'Nov', value: 95, suffix: '%' }, { label: 'Dec', value: 92, suffix: '%' }]} /><section className="univ-card"><p className="univ-kicker">SUBJECT SUMMARY</p><h3>Attendance by subject</h3><div className="subject-attendance">{subjectSummary.map((subject) => <div key={subject.code}><span><strong>{subject.code}</strong><small>{subject.name}</small></span><div className="mini-progress"><i style={{ width: `${subject.rate}%` }} /></div><b>{subject.rate}%</b></div>)}</div></section></div><section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">YOUR RECORD</p><h3>Recent attendance</h3></div></div><DataTable columns={[{ label: 'Date', key: 'date' }, { label: 'Subject', key: 'subject' }, { label: 'Code', key: 'code' }, { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> }]} rows={records} /></section></div>
}

function ExamsModule({ exams, results, onAddMarks, onEdit, onDelete, onView }) {
  return <div className="dashboard-stack"><div className="metric-grid"><MetricCard label="Examinations" value={sampleExams.length} note="This academic year" icon="▧" /><MetricCard label="Upcoming exams" value={sampleExams.filter((row) => row.status === 'Upcoming').length} note="Next in January" icon="◷" tone="blue" /><MetricCard label="Published results" value={results.length} note="Sample results" icon="✓" tone="green" /><MetricCard label="Average performance" value={`${completionRateOf(results)}%`} note="Across visible results" icon="↗" tone="gold" /></div><section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">EXAM CALENDAR</p><h3>Examinations</h3></div></div><div className="exam-cards">{exams.map((exam) => <article className="exam-card" key={exam.id}><span className="calendar-date"><b>{new Date(`${exam.date}T12:00:00`).getDate()}</b><small>{new Date(`${exam.date}T12:00:00`).toLocaleString('en-US', { month: 'short' }).toUpperCase()}</small></span><div><strong>{exam.name}</strong><small>{exam.subject} · {exam.code}</small><small>{exam.semester}</small></div><StatusBadge>{exam.status}</StatusBadge></article>)}</div></section><section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">ACADEMIC PERFORMANCE</p><h3>Results & marks</h3></div><button className="button secondary" type="button" onClick={onAddMarks}>＋ Enter marks</button></div><DataTable columns={[{ label: 'Student', render: (row) => <div><strong className="table-main">{row.student}</strong><small className="table-sub">{row.enrollment}</small></div> }, { label: 'Subject', key: 'subject' }, { label: 'Internal', key: 'internal' }, { label: 'External', key: 'external' }, { label: 'Total', render: (row) => `${row.total}/${row.max}` }, { label: 'Grade', render: (row) => <span className="grade-pill">{row.grade}</span> }, { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> }, { label: 'Actions', render: (row) => <RowActions onView={() => onView(row)} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} /> }]} rows={results} /></section></div>
}

function completionRateOf(results) {
  return results.length ? Math.round(results.reduce((sum, row) => sum + row.total / row.max * 100, 0) / results.length) : 0
}

function StudentResults({ results, exams, onView }) {
  return (
    <div className="dashboard-stack">
      <div className="metric-grid">
        <MetricCard label="Published results" value={results.length} note="Available to view" icon="▧" tone="green" />
        <MetricCard label="Average score" value={`${completionRateOf(results)}%`} note="Across published results" icon="↗" />
        <MetricCard label="Upcoming exams" value={exams.filter((row) => row.status === 'Upcoming').length} note="Check your timetable" icon="◷" tone="blue" />
        <MetricCard label="Current semester" value="4" note="Academic year 2025–26" icon="▤" tone="gold" />
      </div>
      <section className="univ-card module-card">
        <div className="card-heading">
          <div>
            <p className="univ-kicker">YOUR ACADEMIC RECORD</p>
            <h3>Examination results</h3>
          </div>
        </div>
        <DataTable columns={[
          { label: 'Subject', key: 'subject' },
          { label: 'Assessment', key: 'code' },
          { label: 'Internal', key: 'internal' },
          { label: 'External', key: 'external' },
          { label: 'Total', render: (row) => `${row.total}/${row.max}` },
          { label: 'Grade', render: (row) => <span className="grade-pill">{row.grade}</span> },
          { label: 'Result', render: (row) => <StatusBadge>{row.status}</StatusBadge> },
          { label: 'Details', render: (row) => <button className="text-button" type="button" onClick={() => onView(row)}>View →</button> },
        ]} rows={results} />
      </section>
      <section className="univ-card module-card">
        <div className="card-heading">
          <div>
            <p className="univ-kicker">NEXT UP</p>
            <h3>Upcoming examinations</h3>
          </div>
        </div>
        <div className="exam-cards">
          {exams.filter((row) => row.status === 'Upcoming').map((exam) => (
            <article className="exam-card" key={exam.id}>
              <span className="calendar-date">
                <b>{new Date(`${exam.date}T12:00:00`).getDate()}</b>
                <small>{new Date(`${exam.date}T12:00:00`).toLocaleString('en-US', { month: 'short' }).toUpperCase()}</small>
              </span>
              <div>
                <strong>{exam.name}</strong>
                <small>{exam.subject} · {exam.code}</small>
              </div>
              <StatusBadge>{exam.status}</StatusBadge>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function ResultsManagement({ isAdmin, results, loading, error, onEdit }) {
  const average = results.length
    ? Math.round(results.reduce((sum, row) => sum + row.totalMarks / row.maximumMarks * 100, 0) / results.length)
    : 0
  const passed = results.filter((row) => row.resultStatus === 'Pass').length
  const columns = [
    ...(isAdmin ? [{ label: 'Student', render: (row) => <div><strong className="table-main">{row.student}</strong><small className="table-sub">{row.enrollment}</small></div> }] : []),
    { label: 'Subject', key: 'subject' },
    { label: 'Exam', render: (row) => `${row.examType} · ${row.academicYear}` },
    { label: 'Internal', key: 'internalMarks' },
    { label: 'External', key: 'externalMarks' },
    { label: 'Total', render: (row) => `${row.totalMarks}/${row.maximumMarks}` },
    { label: 'Grade', render: (row) => <span className="grade-pill">{row.grade}</span> },
    { label: 'Result', render: (row) => <StatusBadge>{row.resultStatus}</StatusBadge> },
    { label: 'Data', render: (row) => <span className="sample-record-label">{row.isSampleData ? 'DEMO SAMPLE' : 'Managed'}</span> },
    ...(isAdmin ? [{ label: 'Actions', render: (row) => <button className="text-button" type="button" onClick={() => onEdit(row)}>Edit</button> }] : []),
  ]

  return (
    <div className="dashboard-stack">
      {error && <p className="form-message error" role="alert">{error}</p>}
      {loading ? <p className="muted-copy" role="status">Loading results…</p> : (
        <>
          <div className="metric-grid">
            <MetricCard label="Results" value={results.length} note="Matching your selected semester" icon="▧" tone="blue" />
            <MetricCard label="Average score" value={`${average}%`} note="Across visible results" icon="↗" tone="green" />
            <MetricCard label="Passed" value={passed} note="Pass status" icon="✓" tone="green" />
            <MetricCard label="Needs attention" value={results.length - passed} note="Fail status" icon="!" tone="gold" />
          </div>
          <section className="univ-card module-card">
            <div className="card-heading"><div><p className="univ-kicker">{isAdmin ? 'ACADEMIC RECORDS' : 'YOUR ACADEMIC RECORD'}</p><h3>{isAdmin ? 'Results management' : 'Subject-wise results'}</h3></div><span className="record-count">{results.length} results</span></div>
            <DataTable columns={columns} rows={results} emptyText="No results are available for this semester." />
            <p className="data-footnote">Rows labeled DEMO SAMPLE are fictional sample data, not official academic results.</p>
          </section>
        </>
      )}
    </div>
  )
}

function FeesModule({ fees, allFees, paidTotal, pendingTotal, onEdit, onDelete, onReceipt, onViewReceipt }) {
  return <div className="dashboard-stack"><div className="metric-grid"><MetricCard label="Collected fees" value={money(paidTotal)} note="Across all sample accounts" icon="$" tone="green" /><MetricCard label="Pending fees" value={money(pendingTotal)} note="Outstanding balance" icon="◷" tone="gold" /><MetricCard label="Students paid" value={allFees.filter((row) => row.status === 'Paid').length} note="Paid in full" icon="✓" tone="blue" /><MetricCard label="Students pending" value={allFees.filter((row) => row.status !== 'Paid').length} note="Partial or pending" icon="!" /></div><section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">ACCOUNTS</p><h3>Student fee records</h3></div><span className="record-count">{fees.length} records</span></div><DataTable columns={[{ label: 'Student', render: (row) => <div><strong className="table-main">{row.student}</strong><small className="table-sub">{row.enrollment}</small></div> }, { label: 'Semester', key: 'semester' }, { label: 'Total fees', render: (row) => money(row.total) }, { label: 'Paid', render: (row) => money(row.paid) }, { label: 'Pending', render: (row) => money(Math.max(0, row.total - row.paid)) }, { label: 'Payment date', key: 'paymentDate' }, { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> }, { label: 'Actions', render: (row) => <div className="row-actions"><button type="button" onClick={() => onViewReceipt(row)} aria-label="View sample receipt">↗</button><button type="button" onClick={() => onReceipt(row)} aria-label="Download sample receipt">↓</button><button type="button" onClick={() => onEdit(row)} aria-label="Edit fee record">✎</button><button type="button" onClick={() => onDelete(row)} aria-label="Delete fee record">×</button></div> }]} rows={fees} /></section><p className="data-footnote">Receipt downloads contain sample data and are not proof of payment. No payment processing is available.</p></div>
}

function StudentFees({ fees, onReceipt, onViewReceipt }) {
  const fee = fees[0] || sampleFees[0]
  return <div className="dashboard-stack"><div className="metric-grid"><MetricCard label="Semester fees" value={money(fee.total)} note={fee.semester} icon="$" /><MetricCard label="Paid so far" value={money(fee.paid)} note={`Payment date: ${fee.paymentDate}`} icon="✓" tone="green" /><MetricCard label="Balance due" value={money(Math.max(0, fee.total - fee.paid))} note="Sample fee details" icon="◷" tone="gold" /><MetricCard label="Payment status" value={fee.status} note="Illustrative student account" icon="▤" tone="blue" /></div><section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">YOUR ACCOUNT</p><h3>Fee details</h3></div><div className="page-title-actions"><button type="button" className="button secondary" onClick={() => onViewReceipt(fee)}>↗ View receipt</button><button type="button" className="button secondary" onClick={() => onReceipt(fee)}>↓ Download sample receipt</button></div></div><DataTable columns={[{ label: 'Semester', key: 'semester' }, { label: 'Total fees', render: (row) => money(row.total) }, { label: 'Paid amount', render: (row) => money(row.paid) }, { label: 'Balance', render: (row) => money(Math.max(0, row.total - row.paid)) }, { label: 'Payment date', key: 'paymentDate' }, { label: 'Status', render: (row) => <StatusBadge>{row.status}</StatusBadge> }]} rows={fees} /></section><p className="data-footnote">This sample fee summary is for preview only. Payments cannot be made from this screen.</p></div>
}

function FeesManagement({ isAdmin, fees, loading, error, onEdit }) {
  const totalAmount = fees.reduce((sum, fee) => sum + fee.totalAmount, 0)
  const paidAmount = fees.reduce((sum, fee) => sum + fee.paidAmount, 0)
  const pendingAmount = fees.reduce((sum, fee) => sum + fee.pendingAmount, 0)
  const columns = [
    ...(isAdmin ? [{ label: 'Student', render: (row) => <div><strong className="table-main">{row.student}</strong><small className="table-sub">{row.enrollment}</small></div> }] : []),
    { label: 'Fee type', key: 'feeType' },
    { label: 'Academic year', key: 'academicYear' },
    { label: 'Total', render: (row) => money(row.totalAmount) },
    { label: 'Paid', render: (row) => money(row.paidAmount) },
    { label: 'Pending', render: (row) => money(row.pendingAmount) },
    { label: 'Due date', key: 'dueDate' },
    { label: 'Status', render: (row) => <StatusBadge>{row.paymentStatus}</StatusBadge> },
    { label: 'Payment history', render: (row) => row.paymentHistory.length ? <div className="payment-history-list">{row.paymentHistory.map((payment) => <small key={payment.transactionId}>{money(payment.amount)} · {payment.paymentDate} · {payment.paymentMethod} · {payment.transactionId}</small>)}</div> : 'No payments recorded' },
    { label: 'Data', render: (row) => <span className="sample-record-label">{row.isSampleData ? 'DEMO SAMPLE' : 'Managed'}</span> },
    ...(isAdmin ? [{ label: 'Actions', render: (row) => <button className="text-button" type="button" onClick={() => onEdit(row)}>Edit</button> }] : []),
  ]

  return (
    <div className="dashboard-stack">
      {error && <p className="form-message error" role="alert">{error}</p>}
      {loading ? <p className="muted-copy" role="status">Loading fee records…</p> : (
        <>
          <div className="metric-grid">
            <MetricCard label="Total fees" value={money(totalAmount)} note={`${fees.length} fee records`} icon="$" tone="blue" />
            <MetricCard label="Paid amount" value={money(paidAmount)} note="Recorded payments" icon="✓" tone="green" />
            <MetricCard label="Pending amount" value={money(pendingAmount)} note="Outstanding balance" icon="◷" tone="gold" />
            <MetricCard label="Pending records" value={fees.filter((fee) => fee.paymentStatus !== 'Paid').length} note="Partial or pending" icon="!" />
          </div>
          <section className="univ-card module-card">
            <div className="card-heading"><div><p className="univ-kicker">{isAdmin ? 'ACCOUNTS' : 'YOUR ACCOUNT'}</p><h3>{isAdmin ? 'Fees management' : 'Fee details'}</h3></div><span className="record-count">{fees.length} records</span></div>
            <DataTable columns={columns} rows={fees} emptyText="No fee records are available." />
            <p className="data-footnote">Rows labeled DEMO SAMPLE are fictional account examples. No payment is processed by this portal.</p>
          </section>
        </>
      )}
    </div>
  )
}

function TimetableModule({ records, isAdmin, isSampleMode = true, loading = false, error = '', view, day, setView, onEdit, onDelete }) {
  const days = view === 'Day' ? [day === 'All days' ? weekDays[0] : day] : weekDays
  const times = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00']
  const columns = [
    { label: 'Day', key: 'day' },
    { label: 'Time', render: (row) => `${row.start}–${row.end}` },
    { label: 'Subject', key: 'subject' },
    { label: 'Faculty', key: 'faculty' },
    { label: 'Room', key: 'room' },
    { label: 'Semester / division', render: (row) => `${row.semester} · ${row.division}` },
    { label: 'Data', render: (row) => <span className="sample-record-label">{row.isSampleData ? 'DEMO SAMPLE' : 'Managed'}</span> },
    ...(isAdmin ? [{ label: 'Actions', render: (row) => <button className="text-button" type="button" onClick={() => onEdit(row)}>Edit</button> }] : []),
  ]

  return (
    <div className="dashboard-stack">
      {error && <p className="form-message error" role="alert">{error}</p>}
      {loading ? <p className="muted-copy" role="status">Loading timetable…</p> : (
        <>
          <section className="univ-card module-card">
            <div className="card-heading"><div><p className="univ-kicker">CLASS SCHEDULE</p><h3>{view === 'Week' ? 'Weekly timetable' : `Daily timetable · ${days[0]}`}</h3></div><div className="segmented-control"><button className={view === 'Week' ? 'selected' : ''} onClick={() => setView('Week')} type="button">Week</button><button className={view === 'Day' ? 'selected' : ''} onClick={() => setView('Day')} type="button">Day</button></div></div>
            <div className="timetable-scroll"><div className="timetable-grid"><div className="time-column"><div className="day-header">TIME</div>{times.map((time) => <div className="time-slot" key={time}>{time}</div>)}</div>{days.map((day) => {
              const dayRecords = records.filter((row) => row.day === day)
              return <div className="timetable-day" key={day}><div className="day-header">{day.slice(0, 3).toUpperCase()}</div>{dayRecords.length ? dayRecords.map((row) => <article className="lecture-card" key={row.id}><div className="lecture-time">{row.start}–{row.end}</div><strong>{row.subject}</strong><small>{row.code} · {row.faculty}</small><small>{row.room} · {row.semester} · Div {row.division}</small>{!isSampleMode && row.isSampleData && <span className="sample-record-label">DEMO SAMPLE</span>}{isAdmin && <div className="lecture-actions"><button type="button" onClick={() => onEdit(row)}>Edit</button>{isSampleMode && onDelete && <button type="button" onClick={() => onDelete(row)}>Delete</button>}</div>}</article>) : <div className="empty-day">No lectures</div>}</div>
            })}</div></div>
          </section>
          {isAdmin && <section className="univ-card module-card"><div className="card-heading"><div><p className="univ-kicker">ALL LECTURES</p><h3>Schedule records</h3></div></div><DataTable columns={columns} rows={records} /></section>}
          <p className="data-footnote">{isSampleMode ? 'Schedule entries are temporary demo content.' : 'Timetables are shared by department, semester and division. DEMO SAMPLE rows are fictional schedules.'}</p>
        </>
      )}
    </div>
  )
}
