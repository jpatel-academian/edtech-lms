import mongoose from 'mongoose';
import { COURSE_LEVELS } from '../constants/index.js';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true },
    category: { type: String, required: [true, 'Category is required'], trim: true },
    level: { type: String, enum: COURSE_LEVELS, default: 'Beginner' },
    thumbnail: { type: String, default: '' },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

courseSchema.index({ title: 'text', description: 'text', category: 'text' });

export default mongoose.model('Course', courseSchema);
