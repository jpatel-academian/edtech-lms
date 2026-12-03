import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import ApiError from '../utils/ApiError.js';
import pick from '../utils/pick.js';

const UPDATABLE_FIELDS = ['title', 'content', 'videoUrl', 'order'];

export const listLessons = (courseId) => Lesson.find({ course: courseId }).sort('order createdAt');

export const createLesson = async (courseId, data) => {
  const order = data.order ?? (await Lesson.countDocuments({ course: courseId })) + 1;
  return Lesson.create({ course: courseId, title: data.title, content: data.content, videoUrl: data.videoUrl, order });
};

export const updateLesson = async (courseId, lessonId, data) => {
  const lesson = await Lesson.findOneAndUpdate({ _id: lessonId, course: courseId }, pick(data, UPDATABLE_FIELDS), { returnDocument: 'after', runValidators: true });
  if (!lesson) throw ApiError.notFound('Lesson not found');
  return lesson;
};

/** Delete a lesson and drop it from every student's completed list. */
export const deleteLesson = async (courseId, lessonId) => {
  const lesson = await Lesson.findOneAndDelete({ _id: lessonId, course: courseId });
  if (!lesson) throw ApiError.notFound('Lesson not found');
  await Enrollment.updateMany({ course: courseId }, { $pull: { completedLessons: lessonId } });
};
