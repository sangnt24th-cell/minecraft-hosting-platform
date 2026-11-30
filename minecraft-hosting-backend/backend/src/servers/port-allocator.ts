import * as net from 'net';

// Kiểm tra cổng có đang được tiến trình nào trên máy chủ chiếm không.
export function isPortFree(port: number, host = '0.0.0.0'): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, host);
  });
}

// Chọn cổng nhỏ nhất trong dải mà không nằm trong `used` và còn trống thật trên máy.
export async function pickFreePort(
  range: { min: number; max: number },
  used: Set<number>,
  check: (port: number) => Promise<boolean> = isPortFree,
): Promise<number | null> {
  for (let port = range.min; port <= range.max; port++) {
    if (used.has(port)) continue;
    if (await check(port)) return port;
  }
  return null;
}

// Mutex đơn giản: các lần cấp cổng chạy lần lượt, tránh 2 request đồng thời nhận cùng một cổng.
export class Mutex {
  private tail: Promise<unknown> = Promise.resolve();
  run<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.tail.then(fn, fn);
    this.tail = result.catch(() => undefined);
    return result;
  }
}
