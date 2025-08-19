import 'reflect-metadata';
import { createContainer } from './config/container';
import { createApp } from './app';
import { config, validateEnvironment } from './config/env';

async function startServer(): Promise<void> {
  try {
    validateEnvironment();

    const container = createContainer();

    const app = createApp(container);

    const server = app.listen(config.port, () => {
      console.log(`🚀 Lender service is running on port ${config.port}`);
      console.log(`📈 Environment: ${config.nodeEnv}`);
      console.log(`🛡️  CORS origin: ${config.cors.origin}`);
      console.log(`⏰ Rate limit: ${config.rateLimit.max} requests per ${config.rateLimit.windowMs / 60000} minutes`);
      
      if (config.nodeEnv === 'development') {
        console.log(`📍 API Base URL: http://localhost:${config.port}/api/v1`);
        console.log(`🩺 Health Check: http://localhost:${config.port}/api/v1/health`);
      }
    });

    const gracefulShutdown = (signal: string) => {
      console.log(`\n🔄 Received ${signal}, starting graceful shutdown...`);
      
      server.close((error) => {
        if (error) {
          console.error('❌ Error during server shutdown:', error);
          process.exit(1);
        }
        
        console.log('✅ Server shut down gracefully');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    });

    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      process.exit(1);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}