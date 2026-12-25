import mongoose from 'mongoose'

const resultSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    examType: { type: String, enum: ['Internal', 'External', 'Final'], required: true },
    academicYear: { type: String, required: true, trim: true },
    internalMarks: { type: Number, required: true, min: 0 },
    externalMarks: { type: Number, required: true, min: 0 },
    totalMarks: { type: Number, required: true, min: 0 },
    maximumMarks: { type: Number, required: true, min: 1 },
    grade: { type: String, required: true, trim: true },
    resultStatus: { type: String, enum: ['Pass', 'Fail'], required: true },
    isSampleData: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'results' },
)

resultSchema.index(
  { studentId: 1, subjectId: 1, examType: 1, academicYear: 1 },
  { unique: true },
)

export default mongoose.models.Result || mongoose.model('Result', resultSchema)
