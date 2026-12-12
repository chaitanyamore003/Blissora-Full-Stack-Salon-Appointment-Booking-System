export const ROLE_HOME_PATHS = Object.freeze({
  CUSTOMER: "/account",
  STAFF: "/staff/dashboard",
  ADMIN: "/admin",
});

export function getRoleHome(role) {
  return Object.hasOwn(ROLE_HOME_PATHS, role)
    ? ROLE_HOME_PATHS[role]
    : "/account";
}
