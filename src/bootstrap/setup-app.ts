import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';
import { APP_CONFIG } from 'src/config/app/app.config';

export function setupApp(
  app: NestExpressApplication,
  logger: Logger,
  config: ConfigService,
) {
  app.use(cookieParser());

  // CORS configuration
  const appCfg = config.getOrThrow<{ corsOrigins: string[] }>(APP_CONFIG);
  const corsAllowList = appCfg.corsOrigins;
  app.enableCors({
    origin: (requestOrigin: string, callback) => {
      if (!requestOrigin) {
        callback(null, true);
        return;
      }

      if (corsAllowList.includes(requestOrigin)) {
        callback(null, true);
        return;
      }

      logger.warn(
        `CORS: blocked request from origin "${requestOrigin}" (not in allowList)`,
      );

      callback(null, false);
    },
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // ds mà frontend đc phép gửi tới backend
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'X-Requested-With',
    ],
    credentials: true, // cho phép gửi cookie trong CORS đến backend
  });

  // Validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // loại bỏ các thuộc tính không có trong DTO
      forbidNonWhitelisted: true, // trả lỗi nếu có thuộc tính không có trong DTO
      transform: true, // tự động chuyển đổi kiểu dữ liệu dựa trên DTO
      transformOptions: { enableImplicitConversion: true }, // cho phép chuyển đổi kiểu dữ liệu ngầm định (ví dụ: string -> number)
    }),
  );

  // API versioning
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI, // sử dụng URI versioning (ví dụ: /api/v1/)
    defaultVersion: '1', // phiên bản mặc định nếu không có phiên bản nào được chỉ định
  });

  app.enableShutdownHooks();
}
