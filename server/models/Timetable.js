import mongoose from 'mongoose'

const timetableSchema = new mongoose.Schema(
  {
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
    day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], required: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    classroom: { type: String, required: true, trim: true },
    division: { type: String, required: true, trim: true, default: 'A' },
    academicYear: { type: String, required: true, trim: true },
    isSampleData: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'timetables' },
)

timetableSchema.index(
  { departmentId: 1, semester: 1, division: 1, day: 1, startTime: 1, academicYear: 1 },
  { unique: true },
)
timetableSchema.index(
  { facultyId: 1, day: 1, startTime: 1, academicYear: 1 },
  { unique: true },
)

export default mongoose.models.Timetable || mongoose.model('Timetable', timetableSchema)
