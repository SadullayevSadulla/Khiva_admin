export function hasAdminRole(body) {
  let profile = body;
  for (let depth = 0; depth < 3; depth += 1) {
    const nested = profile?.data || profile?.user || profile?.profile;
    if (!nested || typeof nested !== 'object' || Array.isArray(nested)) break;
    profile = nested;
  }

  const roles = [profile?.role, ...(Array.isArray(profile?.roles) ? profile.roles : [])]
    .map((role) => (typeof role === 'object' && role ? role.name : role))
    .filter(Boolean)
    .map((role) => String(role).trim().toLowerCase().replace(/[\s_-]/g, ''));

  return profile?.isAdmin === true || roles.some((role) => ['admin', 'administrator', 'superadmin'].includes(role));
}