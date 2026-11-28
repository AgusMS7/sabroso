import { Injectable, Logger } from '@nestjs/common';

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

@Injectable()
export class LoggerService {
  private readonly logger = new Logger(LoggerService.name);

  private formatMessage(context: string, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    let formattedMessage = `[${timestamp}] [${context}] ${message}`;

    if (data) {
      formattedMessage += ` - Data: ${JSON.stringify(data, null, 2)}`;
    }

    return formattedMessage;
  }

  log(context: string, message: string, data?: any): void {
    this.logger.log(this.formatMessage(context, message, data));
  }

  info(context: string, message: string, data?: any): void {
    this.logger.log(this.formatMessage(context, message, data));
  }

  warn(context: string, message: string, data?: any): void {
    this.logger.warn(this.formatMessage(context, message, data));
  }

  error(context: string, message: string, error?: any, data?: any): void {
    const errorMessage = error instanceof Error ? error.message : error;
    const stack = error instanceof Error ? error.stack : undefined;

    this.logger.error(
      this.formatMessage(context, message, { ...data, error: errorMessage }),
      stack,
    );
  }

  debug(context: string, message: string, data?: any): void {
    this.logger.debug(this.formatMessage(context, message, data));
  }

  // Specific business operation loggers
  mercadoPagoLog(message: string, data?: any): void {
    this.info('MercadoPago', message, data);
  }

  mercadoPagoError(message: string, error?: any, data?: any): void {
    this.error('MercadoPago', message, error, data);
  }

  orderLog(message: string, data?: any): void {
    this.info('Orders', message, data);
  }

  orderError(message: string, error?: any, data?: any): void {
    this.error('Orders', message, error, data);
  }

  stockLog(message: string, data?: any): void {
    this.info('Stock', message, data);
  }

  stockError(message: string, error?: any, data?: any): void {
    this.error('Stock', message, error, data);
  }

  imageLog(message: string, data?: any): void {
    this.info('Images', message, data);
  }

  imageError(message: string, error?: any, data?: any): void {
    this.error('Images', message, error, data);
  }
}
