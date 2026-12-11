/** An expected, client-facing error that maps directly to an HTTP status. */
export class AppError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message: string) { return new AppError(400, message); }
  static unauthorized(message = 'Authentication required') { return new AppError(401, message); }
  static forbidden(message = 'You do not have permission to do this') { return new AppError(403, message); }
  static notFound(message: string) { return new AppError(404, message); }
  static conflict(message: string) { return new AppError(409, message); }
}
