import mongoose from 'mongoose'

const studentSchema = new mongoose.Schema(
  {
    enrollmentId: { type: String, required: true, trim: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'admin', 'administrator'], default: 'student' },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    semester: { type: Number, min: 1, max: 12, default: null },
    division: { type: String, trim: true, default: '' },
    enrolledSubjects: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
      default: [],
      validate: {
        validator: (subjects) => Array.isArray(subjects) && new Set(subjects.map(String)).size === subjects.length,
        message: 'A subject can only be enrolled once per student.',
      },
    },
  },
  { timestamps: true, collection: 'students' },
)

studentSchema.index({ enrolledSubjects: 1 })

export default mongoose.models.Student || mongoose.model('Student', studentSchema)
