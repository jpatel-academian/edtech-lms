import { configureStore } from '@reduxjs/toolkit';
import recentCoursesReducer from './recentCoursesSlice.js';
import loggerMiddleware from './loggerMiddleware.js';

export const store = configureStore({
  reducer: { recentCourses: recentCoursesReducer },
  middleware: (getDefault) =>
    import.meta.env.DEV ? getDefault().concat(loggerMiddleware) : getDefault(),
});
