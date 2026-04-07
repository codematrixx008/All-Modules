import { useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';

const apiBaseUrl = ((import.meta as any).env.REACT_APP_API_BASE_URL as string | undefined) || 'https://localhost:51682';

export function useNotificationHub({ accessToken, onRefreshRequested }: { accessToken: string; onRefreshRequested: () => void; }) {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      setIsConnected(false);
      return undefined;
    }

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${apiBaseUrl}/hubs/notifications`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect()
      .build();

    const handleRefreshRequested = () => {
      setTimeout(() => {
        onRefreshRequested();
      }, 300);
    };

    connection.on('summaryChanged', handleRefreshRequested);
    // connection.on('listChanged', handleRefreshRequested);
    connection.on('blockingChanged', handleRefreshRequested);
    connection.onreconnecting(() => setIsConnected(false));
    connection.onreconnected(() => {
      setIsConnected(true);
      onRefreshRequested();
    });
    connection.onclose(() => setIsConnected(false));

    connection.start()
      .then(() => setIsConnected(true))
      .catch(() => setIsConnected(false));

    return () => {
      connection.off('summaryChanged', handleRefreshRequested);
      connection.off('listChanged', handleRefreshRequested);
      connection.off('blockingChanged', handleRefreshRequested);
      connection.stop().catch(() => undefined);
    };
  }, [accessToken, onRefreshRequested]);

  return { isConnected };
}
