import mongoose from 'mongoose'

const facultySchema = new mongoose.Schema(
  {
    facultyName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    designation: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: 'faculties' },
)

export default mongoose.models.Faculty || mongoose.model('Faculty', facultySchema)
