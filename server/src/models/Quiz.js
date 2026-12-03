import mongoose from 'mongoose';
import { QUIZ_LIMITS } from '../constants/index.js';

const questionSchema = new mongoose.Schema({
  text: { type: String, required: [true, 'Question text is required'], trim: true },
  options: {
    type: [String],
    validate: [
      (v) => v.length >= QUIZ_LIMITS.MIN_OPTIONS && v.length <= QUIZ_LIMITS.MAX_OPTIONS,
      `A question needs ${QUIZ_LIMITS.MIN_OPTIONS} to ${QUIZ_LIMITS.MAX_OPTIONS} options`,
    ],
  },
  // Hidden from queries by default so students never receive answers.
  correctIndex: { type: Number, required: true, min: 0, select: false },
});

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, unique: true },
    title: { type: String, required: [true, 'Quiz title is required'], trim: true },
    passingScore: { type: Number, default: QUIZ_LIMITS.DEFAULT_PASSING_SCORE, min: 0, max: 100 },
    questions: {
      type: [questionSchema],
      validate: [(v) => v.length > 0, 'Quiz needs at least one question'],
    },
  },
  { timestamps: true }
);

export default mongoose.model('Quiz', quizSchema);
