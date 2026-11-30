import { useEffect, useState } from 'react';
import { fetchEvents, ServerEvent } from '../api/extras';

const META: Record<ServerEvent['eventType'], { label: string; cls: string }> = {
  start: { label: 'Khởi động', cls: 'text-grass' },
  stop: { label: 'Dừng', cls: 'text-muted' },
  restart: { label: 'Restart', cls: 'text-amber' },
  crash: { label: 'Dừng ngoài ý muốn', cls: 'text-danger' },
  error: { label: 'Lỗi', cls: 'text-danger' },
  command: { label: 'Lệnh', cls: 'text-ink' },
};

export function EventsPanel({ serverId }: { serverId: string }) {
  const [events, setEvents] = useState<ServerEvent[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await fetchEvents(serverId);
        if (!cancelled) {
          setEvents(data);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    load();
    const t = setInterval(load, 8000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [serverId]);

  if (failed && !events) return <div className="text-sm text-danger">Không tải được lịch sử sự kiện</div>;
  if (!events) return <div className="text-sm text-muted">Đang tải...</div>;
  if (events.length === 0) return <div className="text-sm text-muted">Chưa có sự kiện nào</div>;

  return (
    <div className="h-full overflow-y-auto max-w-4xl space-y-2 pr-2">
      {events.map((e) => (
        <div key={e.id} className="bg-panel border border-line rounded-md px-4 py-3">
          <div className="flex justify-between text-xs">
            <span className={`font-medium ${META[e.eventType].cls}`}>{META[e.eventType].label}</span>
            <span className="text-muted font-mono">{new Date(e.createdAt).toLocaleString('vi-VN')}</span>
          </div>
          {e.message && <pre className="mt-1.5 text-xs font-mono text-ink whitespace-pre-wrap break-words">{e.message}</pre>}
        </div>
      ))}
    </div>
  );
}
