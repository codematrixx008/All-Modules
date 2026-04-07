SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'Dev_LiveKit_Db') IS NULL
BEGIN
    CREATE DATABASE Dev_LiveKit_Db;
END
GO

USE Dev_LiveKit_Db;
GO

IF OBJECT_ID(N'dbo.LiveSessionEvents', N'U') IS NOT NULL DROP TABLE dbo.LiveSessionEvents;
IF OBJECT_ID(N'dbo.LiveSessions', N'U') IS NOT NULL DROP TABLE dbo.LiveSessions;
IF OBJECT_ID(N'dbo.Astrologers', N'U') IS NOT NULL DROP TABLE dbo.Astrologers;
GO

CREATE TABLE dbo.Astrologers
(
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Astrologers PRIMARY KEY,
    DisplayName NVARCHAR(120) NOT NULL,
    Expertise NVARCHAR(200) NOT NULL,
    AvatarUrl NVARCHAR(500) NOT NULL,
    BioShort NVARCHAR(500) NOT NULL,
    IsActive BIT NOT NULL CONSTRAINT DF_Astrologers_IsActive DEFAULT(1),
    CreatedAtUtc DATETIME2(3) NOT NULL CONSTRAINT DF_Astrologers_CreatedAtUtc DEFAULT SYSUTCDATETIME(),
    UpdatedAtUtc DATETIME2(3) NOT NULL CONSTRAINT DF_Astrologers_UpdatedAtUtc DEFAULT SYSUTCDATETIME()
);
GO

CREATE TABLE dbo.LiveSessions
(
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LiveSessions PRIMARY KEY,
    PublicId NVARCHAR(32) NOT NULL,
    AstrologerId INT NOT NULL,
    StartedByUserId INT NULL,
    AstrologerDisplayNameSnapshot NVARCHAR(120) NOT NULL,
    AstrologerExpertiseSnapshot NVARCHAR(200) NOT NULL,
    AstrologerAvatarUrlSnapshot NVARCHAR(500) NOT NULL,
    AstrologerBioShortSnapshot NVARCHAR(500) NOT NULL,
    Title NVARCHAR(200) NOT NULL,
    Description NVARCHAR(1000) NOT NULL,
    Status NVARCHAR(30) NOT NULL,
    CreatedAtUtc DATETIME2(3) NOT NULL,
    StartRequestedAtUtc DATETIME2(3) NOT NULL,
    ActualStartedAtUtc DATETIME2(3) NULL,
    EndedAtUtc DATETIME2(3) NULL,
    EndedReason NVARCHAR(120) NULL,
    PeakViewerCount INT NOT NULL CONSTRAINT DF_LiveSessions_PeakViewerCount DEFAULT(0),
    ChatEnabled BIT NOT NULL CONSTRAINT DF_LiveSessions_ChatEnabled DEFAULT(1),
    MediaProvider NVARCHAR(50) NOT NULL,
    MediaRoomName NVARCHAR(150) NOT NULL,
    CONSTRAINT UQ_LiveSessions_PublicId UNIQUE (PublicId),
    CONSTRAINT FK_LiveSessions_Astrologers FOREIGN KEY (AstrologerId) REFERENCES dbo.Astrologers(Id)
);
GO

CREATE TABLE dbo.LiveSessionEvents
(
    Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_LiveSessionEvents PRIMARY KEY,
    LiveSessionId INT NOT NULL,
    EventType NVARCHAR(60) NOT NULL,
    EventAtUtc DATETIME2(3) NOT NULL CONSTRAINT DF_LiveSessionEvents_EventAtUtc DEFAULT SYSUTCDATETIME(),
    ActorUserId INT NULL,
    ActorRole NVARCHAR(50) NOT NULL,
    ActorName NVARCHAR(120) NOT NULL,
    Source NVARCHAR(50) NOT NULL,
    PayloadJson NVARCHAR(MAX) NULL,
    CONSTRAINT FK_LiveSessionEvents_LiveSessions FOREIGN KEY (LiveSessionId) REFERENCES dbo.LiveSessions(Id)
);
GO

CREATE INDEX IX_LiveSessions_Status_ActualStartedAtUtc ON dbo.LiveSessions(Status, ActualStartedAtUtc DESC);
CREATE UNIQUE INDEX UX_LiveSessions_OneOpenPerAstrologer ON dbo.LiveSessions(AstrologerId)
WHERE Status IN ('Starting', 'Live');
CREATE INDEX IX_LiveSessionEvents_LiveSessionId_EventAtUtc ON dbo.LiveSessionEvents(LiveSessionId, EventAtUtc);
GO

INSERT INTO dbo.Astrologers (DisplayName, Expertise, AvatarUrl, BioShort)
VALUES
(N'Acharya Dev', N'Vedic Astrology', N'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80', N'15 years of horoscope and kundli guidance.'),
(N'Pandit Ravi', N'Numerology', N'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', N'Daily numerology readings and name analysis.'),
(N'Guru Meera', N'Tarot & Relationships', N'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80', N'Tarot-based love, career, and family consultations.');
GO
