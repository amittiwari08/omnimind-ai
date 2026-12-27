import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { observeInstrument } from './observe.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: observeInstrument,
  });

  // Lets running tasks close properly on Ctrl+C or a container stop.
  app.enableShutdownHooks();

  // Allow the Next.js frontend to call our backend.
  app.enableCors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  });

  // Run the OmniMind API on port 3001 by default.
  await app.listen(process.env.PORT ?? 3001);
}

await bootstrap();
