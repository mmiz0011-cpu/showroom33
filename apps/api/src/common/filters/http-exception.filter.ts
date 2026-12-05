import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);
  constructor(private readonly configService: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const resp = exception.getResponse();
      message = typeof resp === 'string' ? resp : (resp as Record<string, unknown>).message as string || message;
    }

    if (status >= 500) this.logger.error(`Error ${status}: ${request.method} ${request.path}`);
    if (status === 401 || status === 403) this.logger.warn(`Access denied (${status}): ${request.method} ${request.path}`);

    const body: Record<string, unknown> = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.path,
      message: Array.isArray(message) ? message : [message],
    };
    if (this.configService.get('NODE_ENV') === 'development' && exception instanceof Error) {
      body.stack = exception.stack;
    }
    response.status(status).json(body);
  }
}
