import { VersionsService } from './versions.service';

const manifest = {
  versions: [
    { id: '1.21.1', type: 'release' },
    { id: '24w14a', type: 'snapshot' },
    { id: '1.20.4', type: 'release' },
    { id: '1.2.5', type: 'release' },
  ],
};

describe('VersionsService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('chỉ liệt kê release >= 1.7 kèm Java tương ứng', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => manifest } as any);
    const list = await new VersionsService().listReleases();
    expect(list).toEqual([
      { id: '1.21.1', java: 21 },
      { id: '1.20.4', java: 17 },
    ]);
  });

  it('từ chối phiên bản không có trong danh sách Mojang', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, json: async () => manifest } as any);
    const svc = new VersionsService();
    expect(await svc.isValid('1.20.4')).toBe(true);
    expect(await svc.isValid('1.99.9')).toBe(false);
  });

  it('mất mạng -> fallback kiểm tra định dạng', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    const svc = new VersionsService();
    expect(await svc.isValid('1.20.4')).toBe(true);
    expect(await svc.isValid('abc')).toBe(false);
  });
});
