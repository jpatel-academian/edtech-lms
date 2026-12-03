import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    title: { type: String, required: [true, 'Lesson title is required'], trim: true },
    content: { type: String, required: [true, 'Lesson content is required'] },
    videoUrl: { type: String, default: '', trim: true },
    order: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

lessonSchema.index({ course: 1, order: 1 });

export default mongoose.model('Lesson', lessonSchema);
