import * as signalR from '@microsoft/signalr';
import { API_BASE } from '../api/client';

export const liveConnection = new signalR.HubConnectionBuilder()
  .withUrl(`${API_BASE}/hubs/live`)
  .withAutomaticReconnect()
  .configureLogging(signalR.LogLevel.Information)
  .build();

export async function ensureLiveHubConnection() {
  if (liveConnection.state === signalR.HubConnectionState.Disconnected) {
    await liveConnection.start();
  }
}
