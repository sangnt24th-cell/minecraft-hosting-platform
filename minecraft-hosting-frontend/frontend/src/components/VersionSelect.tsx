import { useEffect, useState } from 'react';
import { fetchVersions, MinecraftVersion } from '../api/extras';

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const CLASSES =
  'w-full bg-base border border-line rounded px-3 py-2 text-sm outline-none focus:border-grass font-mono';

// Dropdown phiên bản lấy từ backend (Mojang). Nếu backend không lấy được danh sách
// (mất mạng) thì tự quay về ô nhập tay như cũ.
export function VersionSelect({ value, onChange }: Props) {
  const [versions, setVersions] = useState<MinecraftVersion[] | null>(null);

  useEffect(() => {
    fetchVersions()
      .then((v) => setVersions(v))
      .catch(() => setVersions([]));
  }, []);

  if (versions && versions.length > 0) {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={CLASSES}>
        {!versions.some((v) => v.id === value) && <option value={value}>{value}</option>}
        {versions.map((v) => (
          <option key={v.id} value={v.id}>
            {v.id} (Java {v.java})
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      required
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={CLASSES}
      placeholder="1.20.4"
    />
  );
}
