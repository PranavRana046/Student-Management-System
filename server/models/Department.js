import mongoose from 'mongoose'

const departmentSchema = new mongoose.Schema(
  {
    departmentName: { type: String, required: true, unique: true, trim: true },
    departmentCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, trim: true, default: '' },
    headOfDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Faculty', default: null },
  },
  { timestamps: true, collection: 'departments' },
)

export default mongoose.models.Department || mongoose.model('Department', departmentSchema)
