// Chọn phiên bản Java phù hợp theo phiên bản Minecraft.
//   <= 1.16.x        -> Java 8
//   1.17 – 1.20.4    -> Java 17
//   >= 1.20.5        -> Java 21
// Các hàm ở đây là hàm thuần (không phụ thuộc Docker/mạng) nên dễ unit test.

export type JavaMajor = 8 | 17 | 21;

const RELEASE_REGEX = /^1\.(\d{1,2})(?:\.(\d{1,2}))?$/;

export function parseRelease(version: string): { minor: number; patch: number } | null {
  const m = RELEASE_REGEX.exec(version.trim());
  if (!m) return null;
  return { minor: Number(m[1]), patch: m[2] ? Number(m[2]) : 0 };
}

// Dạng hợp lệ: "1.20.4", "1.16", "latest". Snapshot (vd 24w14a) không hỗ trợ.
export function isValidVersionFormat(version: string): boolean {
  if (version.toLowerCase() === 'latest') return true;
  const r = parseRelease(version);
  return r !== null && r.minor >= 7;
}

export function getJavaMajor(version: string): JavaMajor {
  if (version.toLowerCase() === 'latest') return 21;
  const r = parseRelease(version);
  if (!r) return 21;
  if (r.minor <= 16) return 8;
  if (r.minor < 20) return 17;
  if (r.minor === 20) return r.patch >= 5 ? 21 : 17;
  return 21;
}

export function getImageTag(version: string): string {
  return `itzg/minecraft-server:java${getJavaMajor(version)}`;
}
