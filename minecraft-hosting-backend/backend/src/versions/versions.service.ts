import { Injectable, Logger } from '@nestjs/common';
import { isValidVersionFormat, parseRelease, getJavaMajor } from './java-runtime';

const MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json';
const CACHE_TTL_MS = 60 * 60 * 1000;

export interface VersionInfo {
  id: string;
  java: number;
}

@Injectable()
export class VersionsService {
  private readonly logger = new Logger(VersionsService.name);
  private cache: { ids: string[]; at: number } | null = null;

  // Danh sách bản release từ Mojang (cache 1 giờ). Rỗng nếu không gọi được mạng.
  async listReleases(): Promise<VersionInfo[]> {
    const ids = await this.fetchReleaseIds();
    return ids.map((id) => ({ id, java: getJavaMajor(id) }));
  }

  // Có mạng -> kiểm tra đúng danh sách Mojang. Không có mạng -> chỉ kiểm tra định dạng (fallback).
  async isValid(version: string): Promise<boolean> {
    if (!isValidVersionFormat(version)) return false;
    if (version.toLowerCase() === 'latest') return true;
    const ids = await this.fetchReleaseIds();
    if (ids.length === 0) return true;
    return ids.includes(version.trim());
  }

  private async fetchReleaseIds(): Promise<string[]> {
    if (this.cache && Date.now() - this.cache.at < CACHE_TTL_MS) return this.cache.ids;
    try {
      const res = await fetch(MANIFEST_URL, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { versions: { id: string; type: string }[] };
      const ids = data.versions
        .filter((v) => v.type === 'release' && (parseRelease(v.id)?.minor ?? 0) >= 7)
        .map((v) => v.id);
      this.cache = { ids, at: Date.now() };
      return ids;
    } catch (err) {
      this.logger.warn(`Không tải được danh sách phiên bản Mojang: ${(err as Error).message}`);
      return this.cache?.ids ?? [];
    }
  }
}
