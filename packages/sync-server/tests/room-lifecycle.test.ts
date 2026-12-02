import { describe, expect, test } from 'bun:test';
import { loadConfig } from '../src/config.js';
import { createSyncServer } from '../src/index.js';
import { MemorySnapshotStore } from '../src/RoomLoader.js';

describe('room lifecycle', () => {
  test('shutdown drains a room already loading before closing storage', async () => {
    const store = new MemorySnapshotStore();
    let resume!: () => void;
    const barrier = new Promise<void>((resolve) => {
      resume = resolve;
    });
    store.getLatestSnapshot = async () => {
      await barrier;
      return null;
    };
    const app = createSyncServer(loadConfig({ NODE_ENV: 'test' }), store);
    const loading = app.manager.getOrCreate('pending-room');
    const closed = app.close();
    resume();
    await loading;
    await closed;
    expect(app.manager.activeRoomCount).toBe(0);
  });

  test('unloads an idle room after its final client disconnects', async () => {
    const store = new MemorySnapshotStore();
    const app = createSyncServer(
      {
        port: 0,
        host: '127.0.0.1',
        nodeEnv: 'test',
        snapshotDebounceMs: 1,
        roomIdleTimeoutMs: 5,
        d2CommunityNodeLimit: 30,
        snapshotMaxPerRoom: 100,
        snapshotRetentionDays: 30,
        roomTicketTtlSec: 86400,
        userTokenTtlSec: 604800,
        r2MaxUploadBytes: 10_000_000,
        r2UrlExpiresInSec: 900,
      },
      store,
    );
    const room = await app.manager.getOrCreate('lifecycle-room');
    expect(room.id).toBe('lifecycle-room');
    expect(app.manager.activeRoomCount).toBe(1);
    app.manager.release('lifecycle-room');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(app.manager.activeRoomCount).toBe(0);
    await app.close();
  });
});
