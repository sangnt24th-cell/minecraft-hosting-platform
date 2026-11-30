import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ServerInstance, ServerStatus } from '../entities/server-instance.entity';
import { ServerLogMeta, LogEventType } from '../entities/server-log-meta.entity';
import { DockerService } from '../docker/docker.service';

const INTERVAL_MS = 15_000;
const CREATING_TIMEOUT_MS = 15 * 60 * 1000;

// Định kỳ so khớp trạng thái trong DB với trạng thái thật của Docker, để UI không bị "nói dối"
// khi container crash, bị `docker stop/rm` bên ngoài, hoặc việc tạo server bị treo.
@Injectable()
export class ServersReconciler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ServersReconciler.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    @InjectRepository(ServerInstance) private readonly serverRepo: Repository<ServerInstance>,
    @InjectRepository(ServerLogMeta) private readonly logRepo: Repository<ServerLogMeta>,
    private readonly docker: DockerService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), INTERVAL_MS);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const servers = await this.serverRepo.find({
        where: { status: In([ServerStatus.RUNNING, ServerStatus.STOPPED, ServerStatus.CREATING]) },
      });
      for (const s of servers) {
        try {
          await this.reconcileOne(s);
        } catch (err) {
          this.logger.warn(`Reconcile ${s.id} lỗi: ${(err as Error).message}`);
        }
      }
    } finally {
      this.running = false;
    }
  }

  async reconcileOne(s: ServerInstance, now = Date.now()): Promise<void> {
    if (s.status === ServerStatus.CREATING) {
      if (!s.containerId && now - s.updatedAt.getTime() > CREATING_TIMEOUT_MS) {
        await this.update(s, ServerStatus.ERROR, LogEventType.ERROR, 'Tạo server quá thời gian chờ (15 phút)');
      }
      return;
    }
    if (!s.containerId) return;

    const state = await this.docker.getContainerState(s.containerId);
    if (state === 'missing') {
      await this.update(s, ServerStatus.ERROR, LogEventType.ERROR, 'Container không còn tồn tại trên Docker');
    } else if (state === 'stopped' && s.status === ServerStatus.RUNNING) {
      await this.update(s, ServerStatus.STOPPED, LogEventType.CRASH, 'Container đã dừng ngoài ý muốn');
    } else if (state === 'running' && s.status === ServerStatus.STOPPED) {
      await this.update(s, ServerStatus.RUNNING, LogEventType.START, 'Phát hiện container đang chạy, đồng bộ trạng thái');
    }
  }

  private async update(s: ServerInstance, status: ServerStatus, type: LogEventType, message: string) {
    s.status = status;
    await this.serverRepo.save(s);
    await this.logRepo.save(this.logRepo.create({ serverId: s.id, eventType: type, message }));
    this.logger.log(`Server ${s.id} -> ${status}: ${message}`);
  }
}
