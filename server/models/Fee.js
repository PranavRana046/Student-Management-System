import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    paymentDate: { type: Date, required: true },
    paymentMethod: { type: String, required: true, trim: true },
    transactionId: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const feeSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    semester: { type: Number, min: 1, max: 12, default: null },
    academicYear: { type: String, required: true, trim: true },
    feeType: { type: String, enum: ['Tuition', 'Examination', 'Library', 'Other'], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, required: true, min: 0 },
    pendingAmount: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ['Paid', 'Partial', 'Pending'], required: true },
    paymentHistory: { type: [paymentSchema], default: [] },
    dueDate: { type: Date, required: true },
    isSampleData: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'fees' },
)

feeSchema.index(
  { studentId: 1, academicYear: 1, feeType: 1 },
  { unique: true },
)

export default mongoose.models.Fee || mongoose.model('Fee', feeSchema)
