import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret && process.env.NODE_ENV === 'production') {
      throw new Error('Thiếu JWT_SECRET trong môi trường production');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret || 'dev-secret-change-me',
    });
  }

  async validate(payload: { sub: string; username: string; role: string }) {
    // Payload đã được verify chữ ký JWT ở bước trước, chỉ cần map lại thành req.user
    return { id: payload.sub, username: payload.username, role: payload.role };
  }
}
