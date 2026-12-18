export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number = 400) {
    super(message); // let the normal Error class store the message
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}
