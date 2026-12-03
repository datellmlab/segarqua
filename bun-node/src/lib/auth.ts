/** Guard sederhana /api/admin/* & /api/sync: header `Authorization: Bearer <ADMIN_TOKEN>`. */
export function isAdminRequest(req: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return false; // tanpa token di env, admin DITOLAK (fail-closed)
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${token}`;
}
export function adminGuard(req: Request): Response | null {
  if (!isAdminRequest(req))
    return Response.json({ error: "Butuh token admin. Isi ADMIN_TOKEN di env." }, { status: 401 });
  return null;
}
