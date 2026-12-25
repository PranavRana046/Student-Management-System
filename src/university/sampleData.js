export const sampleStudents = [
  { id: 's1', name: 'Jordan Lee', enrollment: 'U2026-0142', email: 'jordan.lee@northstar.edu', phone: '+1 (415) 555-0142', department: 'Computer Science', semester: 'Semester 4', division: 'A', year: '2025–26', admission: 'Aug 18, 2024', image: 'https://i.pravatar.cc/96?img=12' },
  { id: 's2', name: 'Amara Okafor', enrollment: 'U2026-0198', email: 'amara.okafor@northstar.edu', phone: '+1 (415) 555-0198', department: 'Business', semester: 'Semester 2', division: 'B', year: '2025–26', admission: 'Aug 21, 2025', image: 'https://i.pravatar.cc/96?img=47' },
  { id: 's3', name: 'Ethan Chen', enrollment: 'U2025-0091', email: 'ethan.chen@northstar.edu', phone: '+1 (415) 555-0091', department: 'Computer Science', semester: 'Semester 6', division: 'A', year: '2025–26', admission: 'Aug 16, 2023', image: 'https://i.pravatar.cc/96?img=11' },
  { id: 's4', name: 'Sofia Martinez', enrollment: 'U2026-0216', email: 'sofia.martinez@northstar.edu', phone: '+1 (415) 555-0216', department: 'Design', semester: 'Semester 4', division: 'B', year: '2025–26', admission: 'Aug 19, 2024', image: 'https://i.pravatar.cc/96?img=44' },
  { id: 's5', name: 'Noah Williams', enrollment: 'U2025-0177', email: 'noah.williams@northstar.edu', phone: '+1 (415) 555-0177', department: 'Business', semester: 'Semester 6', division: 'A', year: '2025–26', admission: 'Aug 17, 2023', image: 'https://i.pravatar.cc/96?img=13' },
]

export const sampleSubjects = [
  { id: 'sub1', name: 'Data Structures & Algorithms', code: 'CS204', department: 'Computer Science', semester: 'Semester 4', credits: 4, faculty: 'Dr. Morgan', enrolled: 42 },
  { id: 'sub2', name: 'Database Systems', code: 'CS218', department: 'Computer Science', semester: 'Semester 4', credits: 3, faculty: 'Prof. Rivera', enrolled: 38 },
  { id: 'sub3', name: 'User Experience Design', code: 'DS202', department: 'Design', semester: 'Semester 4', credits: 3, faculty: 'Dr. Chen', enrolled: 26 },
  { id: 'sub4', name: 'Financial Accounting', code: 'BA110', department: 'Business', semester: 'Semester 2', credits: 4, faculty: 'Prof. Patel', enrolled: 51 },
  { id: 'sub5', name: 'Software Engineering', code: 'CS306', department: 'Computer Science', semester: 'Semester 6', credits: 4, faculty: 'Dr. Morgan', enrolled: 34 },
  { id: 'sub6', name: 'Business Analytics', code: 'BA306', department: 'Business', semester: 'Semester 6', credits: 3, faculty: 'Prof. Patel', enrolled: 29 },
]

export const sampleAttendance = [
  { id: 'a1', date: '2026-12-22', student: 'Jordan Lee', enrollment: 'U2026-0142', subject: 'Data Structures & Algorithms', code: 'CS204', status: 'Present' },
  { id: 'a2', date: '2026-12-22', student: 'Amara Okafor', enrollment: 'U2026-0198', subject: 'Financial Accounting', code: 'BA110', status: 'Present' },
  { id: 'a3', date: '2026-12-22', student: 'Ethan Chen', enrollment: 'U2025-0091', subject: 'Software Engineering', code: 'CS306', status: 'Absent' },
  { id: 'a4', date: '2026-12-21', student: 'Jordan Lee', enrollment: 'U2026-0142', subject: 'Database Systems', code: 'CS218', status: 'Present' },
  { id: 'a5', date: '2026-12-21', student: 'Sofia Martinez', enrollment: 'U2026-0216', subject: 'User Experience Design', code: 'DS202', status: 'Leave' },
  { id: 'a6', date: '2026-12-20', student: 'Noah Williams', enrollment: 'U2025-0177', subject: 'Financial Accounting', code: 'BA110', status: 'Present' },
  { id: 'a7', date: '2026-12-19', student: 'Jordan Lee', enrollment: 'U2026-0142', subject: 'Data Structures & Algorithms', code: 'CS204', status: 'Present' },
  { id: 'a8', date: '2026-12-19', student: 'Amara Okafor', enrollment: 'U2026-0198', subject: 'Financial Accounting', code: 'BA110', status: 'Absent' },
  { id: 'a9', date: '2026-12-19', student: 'Noah Williams', enrollment: 'U2025-0177', subject: 'Business Analytics', code: 'BA306', status: 'Present' },
]

export const sampleExams = [
  { id: 'e1', name: 'Algorithms Midterm', subject: 'Data Structures & Algorithms', code: 'CS204', date: '2027-01-18', semester: 'Semester 4', status: 'Upcoming' },
  { id: 'e2', name: 'Database Systems Quiz', subject: 'Database Systems', code: 'CS218', date: '2027-01-21', semester: 'Semester 4', status: 'Upcoming' },
  { id: 'e3', name: 'Fall Term Assessment', subject: 'Software Engineering', code: 'CS306', date: '2026-12-12', semester: 'Semester 6', status: 'Published' },
]

export const sampleResults = [
  { id: 'r1', student: 'Jordan Lee', enrollment: 'U2026-0142', subject: 'Data Structures & Algorithms', code: 'CS204', semester: 'Semester 4', internal: 26, external: 58, total: 84, max: 100, grade: 'A', status: 'Passed' },
  { id: 'r2', student: 'Amara Okafor', enrollment: 'U2026-0198', subject: 'Financial Accounting', code: 'BA110', semester: 'Semester 2', internal: 22, external: 51, total: 73, max: 100, grade: 'B', status: 'Passed' },
  { id: 'r3', student: 'Ethan Chen', enrollment: 'U2025-0091', subject: 'Software Engineering', code: 'CS306', semester: 'Semester 6', internal: 18, external: 39, total: 57, max: 100, grade: 'C', status: 'Passed' },
  { id: 'r4', student: 'Sofia Martinez', enrollment: 'U2026-0216', subject: 'User Experience Design', code: 'DS202', semester: 'Semester 4', internal: 29, external: 63, total: 92, max: 100, grade: 'A+', status: 'Passed' },
  { id: 'r5', student: 'Noah Williams', enrollment: 'U2025-0177', subject: 'Business Analytics', code: 'BA306', semester: 'Semester 6', internal: 24, external: 58, total: 82, max: 100, grade: 'A', status: 'Passed' },
]

export const sampleFees = [
  { id: 'f1', student: 'Jordan Lee', enrollment: 'U2026-0142', semester: 'Semester 4', total: 6200, paid: 6200, paymentDate: '2026-12-05', status: 'Paid' },
  { id: 'f2', student: 'Amara Okafor', enrollment: 'U2026-0198', semester: 'Semester 2', total: 5800, paid: 3000, paymentDate: '2026-11-18', status: 'Partial' },
  { id: 'f3', student: 'Ethan Chen', enrollment: 'U2025-0091', semester: 'Semester 6', total: 6400, paid: 0, paymentDate: '—', status: 'Pending' },
  { id: 'f4', student: 'Sofia Martinez', enrollment: 'U2026-0216', semester: 'Semester 4', total: 6200, paid: 6200, paymentDate: '2026-12-08', status: 'Paid' },
  { id: 'f5', student: 'Noah Williams', enrollment: 'U2025-0177', semester: 'Semester 6', total: 6400, paid: 4200, paymentDate: '2026-12-10', status: 'Partial' },
]

export const sampleTimetable = [
  { id: 't1', day: 'Monday', start: '09:00', end: '10:30', subject: 'Data Structures & Algorithms', code: 'CS204', faculty: 'Dr. Morgan', room: 'Room 204', semester: 'Semester 4', division: 'A' },
  { id: 't2', day: 'Monday', start: '11:00', end: '12:30', subject: 'Database Systems', code: 'CS218', faculty: 'Prof. Rivera', room: 'Lab 3', semester: 'Semester 4', division: 'A' },
  { id: 't3', day: 'Tuesday', start: '09:30', end: '11:00', subject: 'User Experience Design', code: 'DS202', faculty: 'Dr. Chen', room: 'Studio 1', semester: 'Semester 4', division: 'B' },
  { id: 't4', day: 'Tuesday', start: '13:00', end: '14:30', subject: 'Financial Accounting', code: 'BA110', faculty: 'Prof. Patel', room: 'Room 112', semester: 'Semester 2', division: 'B' },
  { id: 't5', day: 'Wednesday', start: '10:00', end: '11:30', subject: 'Data Structures & Algorithms', code: 'CS204', faculty: 'Dr. Morgan', room: 'Room 204', semester: 'Semester 4', division: 'A' },
  { id: 't6', day: 'Thursday', start: '11:00', end: '12:30', subject: 'Software Engineering', code: 'CS306', faculty: 'Dr. Morgan', room: 'Lab 2', semester: 'Semester 6', division: 'A' },
  { id: 't7', day: 'Friday', start: '09:00', end: '10:30', subject: 'Database Systems', code: 'CS218', faculty: 'Prof. Rivera', room: 'Lab 3', semester: 'Semester 4', division: 'A' },
  { id: 't8', day: 'Saturday', start: '10:00', end: '11:30', subject: 'Academic Writing', code: 'EN105', faculty: 'Dr. Williams', room: 'Room 108', semester: 'Semester 4', division: 'A' },
  { id: 't9', day: 'Friday', start: '13:00', end: '14:30', subject: 'Business Analytics', code: 'BA306', faculty: 'Prof. Patel', room: 'Room 215', semester: 'Semester 6', division: 'A' },
]

export const sampleActivities = [
  { title: 'Attendance submitted', detail: 'Computer Science · Division A', time: '10 minutes ago', icon: '✓' },
  { title: 'New result published', detail: 'Fall Term Assessment', time: '1 hour ago', icon: '↗' },
  { title: 'Fee payment received', detail: 'Jordan Lee · Semester 4', time: 'Yesterday', icon: '$' },
]

export const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const semesters = ['Semester 2', 'Semester 4', 'Semester 6']
export const departments = ['Business', 'Computer Science', 'Design']
