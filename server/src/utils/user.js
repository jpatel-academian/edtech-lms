/**
 * Public (safe) representation of a user document.
 * @param {{_id:any,name:string,email:string,role:string}} user
 */
export const toPublicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role });
