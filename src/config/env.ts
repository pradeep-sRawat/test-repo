export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  },
  
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX) : 100,
  },
  
  security: {
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
        },
      },
    },
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};

export const validateEnvironment = (): void => {
  const requiredEnvVars = [
    'API_KEY', // For AcmeBank
    'QUICK_LOAN_API_KEY', // For QuickLoan
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0 && config.nodeEnv === 'production') {
    console.warn(`Missing environment variables: ${missingVars.join(', ')}`);
    console.warn('Some lender integrations may not work properly');
  }
};