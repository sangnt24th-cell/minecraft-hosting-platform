import { apiClient } from './client';

export interface ServerEvent {
  id: string;
  eventType: 'start' | 'stop' | 'crash' | 'restart' | 'error' | 'command';
  message: string | null;
  createdAt: string;
}

export interface MinecraftVersion {
  id: string;
  java: number;
}

export async function fetchEvents(serverId: string, limit = 50) {
  const res = await apiClient.get<ServerEvent[]>(`/servers/${serverId}/events`, { params: { limit } });
  return res.data;
}

export async function fetchVersions() {
  const res = await apiClient.get<MinecraftVersion[]>('/servers/versions');
  return res.data;
}
