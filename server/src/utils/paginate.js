export function getPagination(req) {
  if (req.query.page === undefined && req.query.limit === undefined) return null
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200)
  return { page, limit, skip: (page - 1) * limit }
}

export function buildPagination(pagination, total) {
  return {
    page: pagination.page,
    limit: pagination.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / pagination.limit))
  }
}
