import {
  INestApplication,
  UnprocessableEntityException,
  ValidationPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';

/** Prefix, validation, errors and guards. Shared by main.ts and the e2e tests. */
export function configureApp(app: INestApplication) {
  // Global versioned prefix
  app.setGlobalPrefix('api/v1');

  // Global validation pipe with 422 UnprocessableEntity semantics
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      exceptionFactory: (errors) => {
        const messages = errors.map((err) => {
          const constraints = err.constraints ? Object.values(err.constraints) : [];
          return `${err.property}: ${constraints.join(', ')}`;
        });
        return new UnprocessableEntityException({
          message: 'Validation failed',
          errors: messages,
        });
      },
    }),
  );

  // Global exception filter for normalized errors
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global security guards
  const reflector = app.get(Reflector);
  app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));
}
