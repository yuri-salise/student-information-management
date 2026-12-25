import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected server error occurred';
    let errors: string[] | undefined = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, any>;
        message = resObj.message || exception.message;
        if (Array.isArray(resObj.errors)) {
          errors = resObj.errors;
        } else if (Array.isArray(resObj.message)) {
          errors = resObj.message;
          message = 'Validation failed';
        }
      }
    } else if (exception instanceof Error) {
      const errMessage = exception.message || '';
      const code = (exception as any).code;

      if (errMessage.includes('Unique constraint failed') || code === 'P2002') {
        status = HttpStatus.CONFLICT;
        const target = (exception as any)?.meta?.target || 'record';
        message = `A conflict occurred: A ${target} with these details already exists.`;
      } else if (code === 'P2025' || errMessage.includes('Record to update not found')) {
        status = HttpStatus.NOT_FOUND;
        message = 'The requested resource was not found.';
      } else if (code === 'P2003' || errMessage.includes('Foreign key constraint failed')) {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid reference: Related record does not exist or cannot be deleted.';
      } else if (exception.name === 'PrismaClientValidationError') {
        this.logger.warn(`Rejected query: ${errMessage.trim().split('\n').pop()}`);
        status = HttpStatus.BAD_REQUEST;
        message = 'The request has a filter or sort field that does not exist.';
      } else {
        this.logger.error(`Unexpected exception: ${exception.message}`, exception.stack);
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'An internal server error occurred';
      }
    }

    response.status(status).json({
      statusCode: status,
      message,
      ...(errors ? { errors } : {}),
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
