import mongoose from 'mongoose'

const studentSchema = new mongoose.Schema(
  {
    enrollmentId: { type: String, required: true, trim: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, collection: 'students' },
)

export default mongoose.models.Student || mongoose.model('Student', studentSchema)
