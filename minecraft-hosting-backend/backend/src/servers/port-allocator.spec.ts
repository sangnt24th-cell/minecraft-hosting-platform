import * as net from 'net';
import { Mutex, pickFreePort, isPortFree } from './port-allocator';

describe('pickFreePort', () => {
  const range = { min: 100, max: 104 };
  const always = async () => true;

  it('chọn cổng nhỏ nhất chưa dùng', async () => {
    expect(await pickFreePort(range, new Set(), always)).toBe(100);
    expect(await pickFreePort(range, new Set([100, 101]), always)).toBe(102);
  });

  it('bỏ qua cổng bị tiến trình khác chiếm trên máy', async () => {
    const check = async (p: number) => p !== 100;
    expect(await pickFreePort(range, new Set(), check)).toBe(101);
  });

  it('trả null khi hết cổng', async () => {
    expect(await pickFreePort(range, new Set([100, 101, 102, 103, 104]), always)).toBeNull();
  });

  it('isPortFree phát hiện cổng đang bị chiếm', async () => {
    const srv = net.createServer();
    await new Promise<void>((r) => srv.listen(0, '0.0.0.0', r));
    const port = (srv.address() as net.AddressInfo).port;
    expect(await isPortFree(port)).toBe(false);
    await new Promise((r) => srv.close(r));
    expect(await isPortFree(port)).toBe(true);
  });
});

describe('tạo nhiều server đồng thời', () => {
  const simulate = async (useMutex: boolean) => {
    const db = new Set<number>();
    const mutex = new Mutex();
    const slowCheck = () => new Promise<boolean>((r) => setTimeout(() => r(true), 5));
    const create = async () => {
      const port = (await pickFreePort({ min: 1, max: 10 }, db, slowCheck))!;
      await new Promise((r) => setTimeout(r, 5)); // giả lập thời gian ghi DB
      db.add(port);
      return port;
    };
    const ports = await Promise.all(
      [1, 2, 3].map(() => (useMutex ? mutex.run(create) : create())),
    );
    return ports;
  };

  it('không có khoá: 3 request cùng lúc nhận trùng cổng (chứng minh lỗi race)', async () => {
    const ports = await simulate(false);
    expect(new Set(ports).size).toBeLessThan(3);
  });

  it('có Mutex: 3 request cùng lúc nhận 3 cổng khác nhau', async () => {
    const ports = await simulate(true);
    expect(ports).toEqual([1, 2, 3]);
  });

  it('Mutex vẫn chạy tiếp khi một tác vụ bị lỗi', async () => {
    const m = new Mutex();
    await expect(m.run(async () => { throw new Error('x'); })).rejects.toThrow('x');
    await expect(m.run(async () => 5)).resolves.toBe(5);
  });
});
