class ApplicationError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode || 416;
    this.name = "ApplicationError";
  }
}

export default ApplicationError;
