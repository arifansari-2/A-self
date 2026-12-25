function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function errorHandler(err, _req, res, _next) {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file is too large. Maximum size is 5MB.' });
  }
  if (err && err.message && err.message.includes('Only PNG, JPG, JPEG, and WEBP')) {
    return res.status(400).json({ error: err.message });
  }

  const status = err.status || 500;
  const message = err.expose || status < 500
    ? err.message
    : 'An unexpected server error occurred.';

  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  res.status(status).json({ error: message });
}

module.exports = { asyncHandler, errorHandler };
