export function errorHandler(err, req, res, next) {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  const errors = err.errors || undefined;

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
}

export function formatZodErorr(error) {
  const flattened = error.flatten();
  const erorrs = Object.values(flattened)
    .map((f) => Object.values(f))
    .flat()
    .flat();
  return erorrs.length > 0 ? erorrs[0] : "Invalid input";
}
