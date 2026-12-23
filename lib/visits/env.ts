/* Where the visit log is kept, from the environment alone. It imports nothing, so the proxy can ask whether there is a database without loading the database client. */

export const url = () => process.env.TURSO_DATABASE_URL?.trim() ?? '';
export const token = () => process.env.TURSO_AUTH_TOKEN?.trim() ?? '';

/** True once there is somewhere to record visits: a Turso URL with its token, or a local `file:` database for development. */
export function hasDatabase(): boolean {
  const u = url();
  return !!u && (u.startsWith('file:') || !!token());
}
