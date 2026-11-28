import { HttpException, HttpStatus } from '@nestjs/common';

export class ErrorManager extends HttpException {
  constructor(message: string, status: number) {
    super(message, status);
  }

  public static createSignatureError(message: string): HttpException {
    // Check if message already contains status code
    const statusMatch = message.match(/^(\d{3})\s*::\s*(.+)$/);
    if (statusMatch) {
      const statusCode = parseInt(statusMatch[1]);
      const errorMessage = statusMatch[2];
      return new HttpException(errorMessage, statusCode);
    }

    // If no status code pattern found, return an internal server error
    return new HttpException(message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
