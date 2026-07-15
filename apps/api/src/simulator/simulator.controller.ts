import { Controller, Get, Query, Res, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ApiTags } from '@nestjs/swagger';
import { SimulatorService } from './simulator.service';

type SseResponse = {
  setHeader(name: string, value: string): void;
  flushHeaders?: () => void;
  write(chunk: string): void;
  end(): void;
  on(event: 'close', listener: () => void): void;
};

@ApiTags('simulator')
@Controller('simulator')
export class SimulatorController {
  constructor(
    private readonly simulator: SimulatorService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  @Get('stream')
  stream(@Query('token') token: string | undefined, @Res() response: SseResponse) {
    if (!token) {
      throw new UnauthorizedException('Token requerido para el stream en tiempo real');
    }
    try {
      this.jwt.verify(token, { secret: this.config.get<string>('JWT_SECRET', 'development-secret') });
    } catch {
      throw new UnauthorizedException('Token invalido para el stream en tiempo real');
    }

    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.flushHeaders?.();
    response.write(`event: connected\ndata: ${JSON.stringify({ connected: true, timestamp: new Date().toISOString() })}\n\n`);

    const unsubscribe = this.simulator.subscribe((event) => {
      response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
    });

    response.on('close', () => {
      unsubscribe();
      response.end();
    });
  }
}
