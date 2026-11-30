import { ServersReconciler } from './servers-reconciler.service';
import { ServerStatus } from '../entities/server-instance.entity';

function setup(state: 'running' | 'stopped' | 'missing') {
  const saved: any[] = [];
  const logs: any[] = [];
  const serverRepo: any = { save: async (s: any) => saved.push({ ...s }) };
  const logRepo: any = { create: (x: any) => x, save: async (x: any) => logs.push(x) };
  const docker: any = { getContainerState: async () => state };
  return { rec: new ServersReconciler(serverRepo, logRepo, docker), saved, logs };
}
const mk = (status: ServerStatus, extra: any = {}) =>
  ({ id: 's1', status, containerId: 'c1', updatedAt: new Date(), ...extra }) as any;

describe('ServersReconciler', () => {
  it('RUNNING nhưng container đã dừng -> STOPPED + log crash', async () => {
    const { rec, saved, logs } = setup('stopped');
    await rec.reconcileOne(mk(ServerStatus.RUNNING));
    expect(saved[0].status).toBe(ServerStatus.STOPPED);
    expect(logs[0].eventType).toBe('crash');
  });

  it('STOPPED nhưng container đang chạy -> RUNNING', async () => {
    const { rec, saved } = setup('running');
    await rec.reconcileOne(mk(ServerStatus.STOPPED));
    expect(saved[0].status).toBe(ServerStatus.RUNNING);
  });

  it('container biến mất -> ERROR', async () => {
    const { rec, saved } = setup('missing');
    await rec.reconcileOne(mk(ServerStatus.RUNNING));
    expect(saved[0].status).toBe(ServerStatus.ERROR);
  });

  it('trạng thái khớp -> không ghi gì', async () => {
    const { rec, saved } = setup('running');
    await rec.reconcileOne(mk(ServerStatus.RUNNING));
    expect(saved).toHaveLength(0);
  });

  it('CREATING quá 15 phút chưa có container -> ERROR', async () => {
    const { rec, saved } = setup('running');
    const old = new Date(Date.now() - 20 * 60 * 1000);
    await rec.reconcileOne(mk(ServerStatus.CREATING, { containerId: null, updatedAt: old }));
    expect(saved[0].status).toBe(ServerStatus.ERROR);
  });

  it('CREATING còn mới -> giữ nguyên', async () => {
    const { rec, saved } = setup('running');
    await rec.reconcileOne(mk(ServerStatus.CREATING, { containerId: null }));
    expect(saved).toHaveLength(0);
  });
});
