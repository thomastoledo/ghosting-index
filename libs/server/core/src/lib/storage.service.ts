import { Injectable } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { AppConfigService } from './app-config.service';
import { CryptoService } from './crypto.service';

const MIME_EXTENSION_MAP: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

export interface StoredEvidenceFile {
  storageKey: string;
  checksum: string;
}

@Injectable()
export class EvidenceStorageService {
  constructor(
    private readonly appConfig: AppConfigService,
    private readonly crypto: CryptoService,
  ) {}

  async save(
    originalFilename: string,
    mimeType: string,
    content: Buffer,
  ): Promise<StoredEvidenceFile> {
    await mkdir(this.appConfig.uploadsDir, { recursive: true });

    const extension = MIME_EXTENSION_MAP[mimeType] ?? extname(originalFilename);
    const storageKey = `${Date.now()}-${this.crypto.generateOpaqueToken(12)}${extension}`;
    const storagePath = join(this.appConfig.uploadsDir, basename(storageKey));

    await writeFile(storagePath, content);

    return {
      storageKey,
      checksum: this.crypto.checksum(content),
    };
  }

  async read(storageKey: string): Promise<Buffer> {
    return readFile(join(this.appConfig.uploadsDir, basename(storageKey)));
  }
}

@Injectable()
export class VirusScanService {
  async scan(): Promise<'CLEAN'> {
    // TODO: integrate a real scanner for production evidence handling.
    return 'CLEAN';
  }
}

@Injectable()
export class RedactionService {
  async assess(): Promise<'PENDING'> {
    // TODO: integrate redaction pipeline for image and document evidence.
    return 'PENDING';
  }
}
