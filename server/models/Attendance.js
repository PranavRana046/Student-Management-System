import mongoose from 'mongoose'

const attendanceSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['Present', 'Absent', 'Leave'], required: true },
    remarks: { type: String, trim: true, default: '' },
  },
  { timestamps: true, collection: 'attendances' },
)

attendanceSchema.index({ studentId: 1, subjectId: 1, date: 1 }, { unique: true })

export default mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema)
