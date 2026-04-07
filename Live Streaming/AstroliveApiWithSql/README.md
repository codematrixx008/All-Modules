# AstroLive API (MSSQL + Dapper)

## What changed
- MSSQL is now the source of truth for astrologers, live sessions, and session audit events.
- Dapper is used for all database access.
- Viewer presence and chat remain ephemeral in memory/SignalR for live performance.
- Anonymous users can fetch active lives and join as guests.

## Setup
1. Run `astro_live_mssql.sql` on SQL Server.
2. Update `appsettings.Development.json` with your SQL Server connection string and LiveKit credentials.
3. Run the API with `dotnet run` from this folder.

## Main tables
- `dbo.Astrologers`
- `dbo.LiveSessions`
- `dbo.LiveSessionEvents`
