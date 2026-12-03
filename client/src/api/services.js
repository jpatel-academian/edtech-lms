import api from './axios.js';

/** Unwraps `{ success, message, data }` into `data`. */
const d = (p) => p.then((r) => r.data.data);

export const authApi = {
  register: (body) => d(api.post('/auth/register', body)),
  login: (body) => d(api.post('/auth/login', body)),
  me: () => d(api.get('/auth/me')),
};

export const courseApi = {
  list: (params) => d(api.get('/courses', { params })),
  get: (id) => d(api.get(`/courses/${id}`)),
  create: (body) => d(api.post('/courses', body)),
  update: (id, body) => d(api.put(`/courses/${id}`, body)),
  remove: (id) => d(api.delete(`/courses/${id}`)),
};

export const lessonApi = {
  list: (courseId) => d(api.get(`/courses/${courseId}/lessons`)),
  create: (courseId, body) => d(api.post(`/courses/${courseId}/lessons`, body)),
  update: (courseId, id, body) => d(api.put(`/courses/${courseId}/lessons/${id}`, body)),
  remove: (courseId, id) => d(api.delete(`/courses/${courseId}/lessons/${id}`)),
  complete: (courseId, id) => d(api.post(`/courses/${courseId}/lessons/${id}/complete`)),
};

export const enrollmentApi = {
  enroll: (courseId) => d(api.post(`/courses/${courseId}/enroll`)),
  status: (courseId) => d(api.get(`/courses/${courseId}/enrollment`)),
  mine: () => d(api.get('/enrollments/my')),
};

export const quizApi = {
  get: (courseId) => d(api.get(`/courses/${courseId}/quiz`)),
  save: (courseId, body) => d(api.put(`/courses/${courseId}/quiz`, body)),
  remove: (courseId) => d(api.delete(`/courses/${courseId}/quiz`)),
  submit: (courseId, answers) => d(api.post(`/courses/${courseId}/quiz/submit`, { answers })),
  attempts: (courseId) => d(api.get(`/courses/${courseId}/quiz/attempts`)),
};

export const dashboardApi = {
  student: () => d(api.get('/dashboard/student')),
  admin: () => d(api.get('/dashboard/admin')),
};
