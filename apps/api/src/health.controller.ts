import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'INCORP Security Management Platform API',
      timestamp: new Date().toISOString()
    };
  }
}
