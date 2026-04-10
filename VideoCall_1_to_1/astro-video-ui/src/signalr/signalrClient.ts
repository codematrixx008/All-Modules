import * as signalR from "@microsoft/signalr";
import { API_BASE_URL } from "../lib/callApi";

export const connection = new signalR.HubConnectionBuilder()
  .withUrl(`${API_BASE_URL}/hubs/call`)
  .withAutomaticReconnect()
  .configureLogging(signalR.LogLevel.Information)
  .build();

export const startConnection = async () => {
  if (connection.state === signalR.HubConnectionState.Disconnected) {
    await connection.start();
    console.log("SignalR connected");
  }
};
