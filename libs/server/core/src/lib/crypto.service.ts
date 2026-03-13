import { Injectable } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { AppConfigService } from './app-config.service';

@Injectable()
export class CryptoService {
  constructor(private readonly appConfig: AppConfigService) {}

  private get key(): Buffer {
    return createHash('sha256')
      .update(this.appConfig.encryptionKey, 'utf8')
      .digest();
  }

  generateOpaqueToken(size = 32): string {
    return randomBytes(size).toString('base64url');
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  checksum(content: Buffer): string {
    return createHash('sha256').update(content).digest('hex');
  }

  encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();

    return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
  }

  decrypt(payload: string): string {
    const [iv, tag, encrypted] = payload.split('.');

    if (!iv || !tag || !encrypted) {
      throw new Error('Invalid encrypted payload format');
    }

    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      Buffer.from(iv, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));

    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }
}
