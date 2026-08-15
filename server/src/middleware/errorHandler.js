export function errorHandler(err, req, res, next) {
  console.error(err)
  const isValidation = err.name === 'ValidationError'
  const isCastError = err.name === 'CastError'
  const isDuplicate = err.code === 11000

  const status = isValidation ? 400 : isCastError ? 400 : isDuplicate ? 409 : err.status || 500
  const errorKey = isValidation ? 'validationError' : isCastError ? 'invalidId' : isDuplicate ? 'duplicateKey' : 'serverError'
  const message = isCastError ? 'Invalid identifier format' : err.message || 'Internal server error'

  res.status(status).json({ success: false, error: errorKey, message })
}
