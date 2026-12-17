import * as dashboardService from '../../services/dashboardService.js';
import { requireAdmin, requireStudent } from '../guards.js';

export default {
  Query: {
    studentDashboard: (_, __, ctx) => dashboardService.studentDashboard(requireStudent(ctx).id),
    adminDashboard: (_, __, ctx) => {
      requireAdmin(ctx);
      return dashboardService.adminDashboard();
    },
  },
};
