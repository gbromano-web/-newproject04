-- Mobile app push notifications (live: 19_device_push_tokens).
-- One row per phone an agent signed in on. Expo push tokens are not secret
-- credentials, but they identify a device, so the table is closed like every other.
--
-- Rollback:
--   DROP TABLE IF EXISTS "DevicePushToken";

CREATE TABLE IF NOT EXISTS "DevicePushToken" (
  "id" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "agentId" TEXT NOT NULL REFERENCES "Agent"("id") ON DELETE CASCADE,
  "platform" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DevicePushToken_pkey" PRIMARY KEY ("id"),
  CONSTRAINT device_push_platform CHECK ("platform" IN ('ios', 'android')),
  CONSTRAINT device_push_token_format CHECK ("token" ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,200}\]$')
);
CREATE UNIQUE INDEX IF NOT EXISTS "DevicePushToken_token_key" ON "DevicePushToken"("token");
CREATE INDEX IF NOT EXISTS "DevicePushToken_agentId_idx" ON "DevicePushToken"("agentId");
ALTER TABLE "DevicePushToken" ENABLE ROW LEVEL SECURITY;
