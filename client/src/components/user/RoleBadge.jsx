import { ROLES } from '../../constants/index.js';
import Badge from '../common/Badge.jsx';

/** Small role pill (admin / student). */
export default function RoleBadge({ role }) {
  return <Badge tone={role === ROLES.ADMIN ? 'brand' : 'neutral'}><span className="capitalize">{role}</span></Badge>;
}
