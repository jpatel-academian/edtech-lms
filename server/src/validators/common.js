import { param } from 'express-validator';

/** Validate that a route param is a Mongo ObjectId. */
export const mongoId = (name) => param(name).isMongoId().withMessage(`Invalid ${name}`);

export const courseIdParam = [mongoId('courseId')];
export const courseAndLessonParams = [mongoId('courseId'), mongoId('lessonId')];
