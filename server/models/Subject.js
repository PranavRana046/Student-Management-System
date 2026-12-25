import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema(
  {
    subjectName: { type: String, required: true, trim: true },
    subjectCode: { type: String, required: true, trim: true, uppercase: true, unique: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', required: true },
    credits: { type: Number, required: true, min: 1, max: 30 },
  },
  { timestamps: true, collection: 'subjects' },
)

export default mongoose.models.Subject || mongoose.model('Subject', subjectSchema)
