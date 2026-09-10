import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, UnprocessableEntityException } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 1. Enable CORS for frontend client
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // 2. Global versioned prefix
  app.setGlobalPrefix('api/v1');

  // 3. Global validation pipe with 422 UnprocessableEntity semantics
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

  // 4. Global exception filter for normalized errors
  app.useGlobalFilters(new AllExceptionsFilter());

  // 5. Global security guards
  const reflector = app.get(Reflector);
  app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));

  // 6. Swagger / OpenAPI documentation
  const config = new DocumentBuilder()
    .setTitle('Student Information Management System API')
    .setDescription(
      'Authoritative RESTful API for Academic Records, Authentication, Enrollment, and Grades.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter your JWT access token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Backend API running on: http://localhost:${port}/api/v1`);
  console.log(`Swagger OpenAPI Documentation: http://localhost:${port}/api/docs`);
}
await bootstrap();
