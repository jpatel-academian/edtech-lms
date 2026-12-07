import { createSlice } from '@reduxjs/toolkit';

const MAX_ITEMS = 4;

/** Keeps the last few courses the user opened (newest first, no duplicates). */
const recentCoursesSlice = createSlice({
  name: 'recentCourses',
  initialState: { items: [] },
  reducers: {
    courseViewed(state, { payload }) {
      state.items = [payload, ...state.items.filter((c) => c._id !== payload._id)].slice(0, MAX_ITEMS);
    },
    clearRecent(state) {
      state.items = [];
    },
  },
});

export const { courseViewed, clearRecent } = recentCoursesSlice.actions;
export const selectRecentCourses = (state) => state.recentCourses.items;
export default recentCoursesSlice.reducer;
