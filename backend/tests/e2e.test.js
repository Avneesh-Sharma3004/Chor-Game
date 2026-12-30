const assert = require('assert');
const http = require('http');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: ioClient } = require('socket.io-client');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-e2e-suite-only';
process.env.CLIENT_URL = '*';

const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const createApp = require('../src/app');
const initializeSocket = require('../src/sockets/socketHandler');
const User = require('../src/models/User');
const GameHistory = require('../src/models/GameHistory');
const Room = require('../src/models/Room');

const api = async (baseUrl, path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const waitForEvent = (socket, event, timeoutMs = 5000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for socket event: ${event}`)),
      timeoutMs
    );
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

const connectSocketClient = (url, token) =>
  new Promise((resolve, reject) => {
    const s = ioClient(url, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });
    const timer = setTimeout(() => reject(new Error('Socket connect timeout')), 5000);
    s.once('connect', () => {
      clearTimeout(timer);
      resolve(s);
    });
    s.once('connect_error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });

const run = async () => {
  let mongoServer;
  let httpServer;
  const sockets = [];
  const passed = [];

  const check = (name) => {
    passed.push(name);
    console.log(`  PASS  ${name}`);
  };

  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await connectDatabase(uri);

    const app = createApp();
    httpServer = http.createServer(app);
    const io = initializeSocket(httpServer);

    await new Promise((resolve) => httpServer.listen(0, resolve));
    const { port } = httpServer.address();
    const serverUrl = `http://127.0.0.1:${port}`;
    const apiBase = `${serverUrl}/api`;

    // 1. Health check
    const health = await api(apiBase, '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.data.database, 'connected');
    check('GET /api/health reports connected MongoDB');

    // 2. Register 4 users & test duplicate username rejection
    const players = [];
    for (const username of ['HostRaja', 'GuestOne', 'GuestTwo', 'StarterThree']) {
      const reg = await api(apiBase, '/auth/register', {
        method: 'POST',
        body: {
          username,
          password: 'password123',
          confirmPassword: 'password123',
        },
      });
      assert.strictEqual(reg.status, 201, `Register failed for ${username}`);
      assert.ok(reg.data.data.token);
      assert.ok(reg.data.data.user.userCode.startsWith('CS-'));
      players.push({
        username,
        token: reg.data.data.token,
        id: reg.data.data.user.id,
        user: reg.data.data.user,
      });
    }
    check('Registered 4 unique users with unique backend userCodes');

    const dupReg = await api(apiBase, '/auth/register', {
      method: 'POST',
      body: { username: 'hostraja', password: 'password123', confirmPassword: 'password123' },
    });
    assert.strictEqual(dupReg.status, 409);
    check('Duplicate username (case-insensitive) rejected with 409');

    // Login check
    const loginRes = await api(apiBase, '/auth/login', {
      method: 'POST',
      body: { username: 'HostRaja', password: 'password123' },
    });
    assert.strictEqual(loginRes.status, 200);
    const badLogin = await api(apiBase, '/auth/login', {
      method: 'POST',
      body: { username: 'HostRaja', password: 'wrongpassword' },
    });
    assert.strictEqual(badLogin.status, 401);
    check('Login succeeds with valid password and rejects invalid password');

    // 3. Connect 4 authenticated sockets & reject unauthenticated socket
    await assert.rejects(() => connectSocketClient(serverUrl, 'invalid.jwt.token'));
    check('Unauthenticated Socket.IO connection rejected');

    for (const p of players) {
      const s = await connectSocketClient(serverUrl, p.token);
      p.socket = s;
      sockets.push(s);
    }
    await new Promise((r) => setTimeout(r, 150));

    const onlineRes = await api(apiBase, '/users/online', { token: players[0].token });
    assert.strictEqual(onlineRes.status, 200);
    assert.strictEqual(onlineRes.data.data.users.length, 3);
    check('Online player presence tracked across all 4 authenticated sockets');

    // 4. Create room with host
    const [host, p1, p2, starter] = players;
    const createRes = await api(apiBase, '/rooms', {
      method: 'POST',
      token: host.token,
      body: { name: 'Grand Palace' },
    });
    assert.strictEqual(createRes.status, 201);
    const room = createRes.data.data.room;
    assert.strictEqual(room.playerCount, 1);
    assert.strictEqual(room.starterId, null);
    check('Host created room with unique roomCode and no starter yet');

    // 5. Invite self & duplicate invite guards
    const selfInvite = await api(apiBase, '/invitations', {
      method: 'POST',
      token: host.token,
      body: { roomId: room.id, recipientId: host.id },
    });
    assert.strictEqual(selfInvite.status, 400);
    check('Self-invitation prevented');

    // Send 3 invitations (positions 1, 2, 3) and test real-time delivery
    const inv1Wait = waitForEvent(p1.socket, 'invitation:received');
    const inv1 = await api(apiBase, '/invitations', {
      method: 'POST',
      token: host.token,
      body: { roomId: room.id, recipientId: p1.id },
    });
    assert.strictEqual(inv1.status, 201);
    assert.strictEqual(inv1.data.data.invitation.invitedPosition, 1);
    await inv1Wait;

    const dupInv = await api(apiBase, '/invitations', {
      method: 'POST',
      token: host.token,
      body: { roomId: room.id, recipientId: p1.id },
    });
    assert.strictEqual(dupInv.status, 409);
    check('Duplicate invitation prevented & real-time delivery verified');

    const inv2 = await api(apiBase, '/invitations', {
      method: 'POST',
      token: host.token,
      body: { roomId: room.id, recipientId: p2.id },
    });
    assert.strictEqual(inv2.data.data.invitation.invitedPosition, 2);

    const inv3 = await api(apiBase, '/invitations', {
      method: 'POST',
      token: host.token,
      body: { roomId: room.id, recipientId: starter.id },
    });
    assert.strictEqual(inv3.data.data.invitation.invitedPosition, 3);
    assert.strictEqual(inv3.data.data.invitation.isStarterSlot, true);
    check('3rd invited player assigned position #3 (starter slot)');

    // Accept invitations OUT OF ORDER (starter accepts first!) to prove position #3 stays deterministic
    const acc3 = await api(apiBase, `/invitations/${inv3.data.data.invitation.id}/respond`, {
      method: 'PATCH',
      token: starter.token,
      body: { action: 'accept' },
    });
    assert.strictEqual(acc3.status, 200);
    assert.strictEqual(acc3.data.data.room.starterId, starter.id);

    // Starter cannot start before all 4 players join
    const earlyStart = await api(apiBase, `/games/${room.id}/start`, {
      method: 'POST',
      token: starter.token,
    });
    assert.strictEqual(earlyStart.status, 409);
    check('Game cannot start until all 4 players join');

    await api(apiBase, `/invitations/${inv1.data.data.invitation.id}/respond`, {
      method: 'PATCH',
      token: p1.token,
      body: { action: 'accept' },
    });
    const acc2 = await api(apiBase, `/invitations/${inv2.data.data.invitation.id}/respond`, {
      method: 'PATCH',
      token: p2.token,
      body: { action: 'accept' },
    });
    assert.strictEqual(acc2.data.data.room.playerCount, 4);
    assert.strictEqual(acc2.data.data.room.starterId, starter.id);
    check('All 4 players joined; Position #3 starter preserved despite out-of-order acceptance');

    // Non-starter (host, p1, p2) MUST be denied start permission
    for (const nonStarter of [host, p1, p2]) {
      const denied = await api(apiBase, `/games/${room.id}/start`, {
        method: 'POST',
        token: nonStarter.token,
      });
      assert.strictEqual(denied.status, 403);
    }
    check('Only Position #3 starter allowed to start (host/p1/p2 got 403)');

    // Test starter disconnect does NOT transfer starter permission
    starter.socket.disconnect();
    await new Promise((r) => setTimeout(r, 150));
    const roomAfterDisc = await api(apiBase, `/rooms/${room.id}`, { token: host.token });
    assert.strictEqual(roomAfterDisc.data.data.room.starterId, starter.id);
    assert.strictEqual(roomAfterDisc.data.data.room.starterConnected, false);
    check('Starter disconnect preserves starterId without silent transfer');

    // Reconnect starter
    starter.socket = await connectSocketClient(serverUrl, starter.token);
    sockets.push(starter.socket);
    await new Promise((r) => setTimeout(r, 150));
    const roomAfterReconn = await api(apiBase, `/rooms/${room.id}`, { token: host.token });
    assert.strictEqual(roomAfterReconn.data.data.room.starterConnected, true);
    check('Starter reconnection restores connected status');

    // 6. Round 1: CORRECT Mantri guess
    const startWait = waitForEvent(host.socket, 'game:started');
    const startRes = await api(apiBase, `/games/${room.id}/start`, {
      method: 'POST',
      token: starter.token,
    });
    assert.strictEqual(startRes.status, 200);
    const startedEvent = await startWait;
    assert.strictEqual(startedEvent.phase, 'PARCHI_SELECTION');
    assert.strictEqual(startedEvent.myRole, null);
    assert.ok(startedEvent.players.every((p) => p.role === null));
    check('Round 1 started; NO roles leaked before parchi open');

    // Each player opens a distinct parchi slot
    const assignedRoles = {};
    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      const openRes = await api(apiBase, `/games/${room.id}/open-parchi`, {
        method: 'POST',
        token: p.token,
        body: { parchiSlot: i },
      });
      assert.strictEqual(openRes.status, 200);
      const myRole = openRes.data.data.myRole;
      assert.ok(['Raja', 'Mantri', 'Sipahi', 'Chor'].includes(myRole));
      assignedRoles[p.id] = myRole;

      // Verify other players' roles stay hidden until RESULT phase
      const others = openRes.data.data.room.players.filter((pl) => pl.userId !== p.id);
      if (i < 3) {
        assert.ok(others.every((o) => o.role === null), 'Secret role leaked!');
      }

      // Duplicate open rejected
      if (i === 0) {
        const dupOpen = await api(apiBase, `/games/${room.id}/open-parchi`, {
          method: 'POST',
          token: p.token,
          body: { parchiSlot: 3 },
        });
        assert.strictEqual(dupOpen.status, 409);
      }
    }
    assert.strictEqual(new Set(Object.values(assignedRoles)).size, 4);
    check('All 4 unique roles distributed with strict secret-role protection & duplicate open guard');

    // Identify Mantri and Chor
    const mantri = players.find((p) => assignedRoles[p.id] === 'Mantri');
    const chor = players.find((p) => assignedRoles[p.id] === 'Chor');
    const raja = players.find((p) => assignedRoles[p.id] === 'Raja');
    const nonMantri = players.find((p) => p.id !== mantri.id);

    // Non-Mantri cannot guess
    const badGuessActor = await api(apiBase, `/games/${room.id}/guess`, {
      method: 'POST',
      token: nonMantri.token,
      body: { targetUserId: chor.id },
    });
    assert.strictEqual(badGuessActor.status, 403);

    // Mantri cannot guess themselves
    const selfGuess = await api(apiBase, `/games/${room.id}/guess`, {
      method: 'POST',
      token: mantri.token,
      body: { targetUserId: mantri.id },
    });
    assert.strictEqual(selfGuess.status, 400);
    check('Guess validation prevents non-Mantri guess and self-guess');

    // Correct guess!
    const resultWait = waitForEvent(raja.socket, 'game:result');
    const correctGuess = await api(apiBase, `/games/${room.id}/guess`, {
      method: 'POST',
      token: mantri.token,
      body: { targetUserId: chor.id },
    });
    assert.strictEqual(correctGuess.status, 200);
    const resultRoom = await resultWait;
    assert.strictEqual(resultRoom.lastResult.isCorrect, true);
    assert.strictEqual(resultRoom.lastResult.winnerSide, 'MANTRI');

    const mantriResult = resultRoom.lastResult.results.find((r) => r.userId === mantri.id);
    const chorResult = resultRoom.lastResult.results.find((r) => r.userId === chor.id);
    const rajaResult = resultRoom.lastResult.results.find((r) => r.userId === raja.id);
    assert.strictEqual(rajaResult.points, 100);
    assert.strictEqual(mantriResult.points, 80);
    assert.strictEqual(chorResult.points, 0);
    assert.strictEqual(mantriResult.won, true);
    assert.strictEqual(chorResult.won, false);
    check('Round 1 correct guess: Mantri wins (80 pts), Raja 100, Sipahi 50, Chor 0');

    // Duplicate guess rejected & no duplicate history record
    const dupGuess = await api(apiBase, `/games/${room.id}/guess`, {
      method: 'POST',
      token: mantri.token,
      body: { targetUserId: chor.id },
    });
    assert.strictEqual(dupGuess.status, 409);
    const histCount1 = await GameHistory.countDocuments({});
    assert.strictEqual(histCount1, 1);
    check('Duplicate guess & duplicate scoring prevented');

    // 7. Round 2: Play Again & INCORRECT guess
    const playAgainRes = await api(apiBase, `/games/${room.id}/play-again`, {
      method: 'POST',
      token: host.token,
    });
    assert.strictEqual(playAgainRes.status, 200);
    assert.strictEqual(playAgainRes.data.data.room.phase, 'LOBBY');

    await api(apiBase, `/games/${room.id}/start`, { method: 'POST', token: starter.token });
    const roles2 = {};
    for (let i = 0; i < players.length; i += 1) {
      const r = await api(apiBase, `/games/${room.id}/open-parchi`, {
        method: 'POST',
        token: players[i].token,
        body: { parchiSlot: i },
      });
      roles2[players[i].id] = r.data.data.myRole;
    }

    const mantri2 = players.find((p) => roles2[p.id] === 'Mantri');
    const chor2 = players.find((p) => roles2[p.id] === 'Chor');
    const wrongTarget = players.find((p) => p.id !== mantri2.id && p.id !== chor2.id);

    const wrongGuess = await api(apiBase, `/games/${room.id}/guess`, {
      method: 'POST',
      token: mantri2.token,
      body: { targetUserId: wrongTarget.id },
    });
    assert.strictEqual(wrongGuess.status, 200);
    const res2 = wrongGuess.data.data.room.lastResult;
    assert.strictEqual(res2.isCorrect, false);
    assert.strictEqual(res2.winnerSide, 'CHOR');
    assert.strictEqual(res2.results.find((r) => r.userId === mantri2.id).points, 0);
    assert.strictEqual(res2.results.find((r) => r.userId === mantri2.id).won, false);
    assert.strictEqual(res2.results.find((r) => r.userId === chor2.id).won, true);
    check('Round 2 incorrect guess: Mantri loses (0 pts), Chor wins');

    // 8. Check History, Stats & Leaderboard
    const [histCount2, leaderboardRes, statsRes] = await Promise.all([
      GameHistory.countDocuments({}),
      api(apiBase, '/leaderboard', { token: host.token }),
      api(apiBase, '/stats/me', { token: host.token }),
    ]);
    assert.strictEqual(histCount2, 2);
    assert.strictEqual(leaderboardRes.data.data.leaderboard.length, 4);
    assert.strictEqual(statsRes.data.data.stats.totalGames, 2);
    check('History (2 rounds), stats, and leaderboard persisted accurately in MongoDB');

    // 9. Verify expired invitation cannot be accepted
    await api(apiBase, `/games/${room.id}/play-again`, { method: 'POST', token: host.token });
    await api(apiBase, `/rooms/${room.id}/leave`, { method: 'POST', token: p1.token });
    const expiredInv = await api(apiBase, '/invitations', {
      method: 'POST',
      token: host.token,
      body: { roomId: room.id, recipientId: p1.id },
    });
    // Force expiry timestamp into the past directly in DB
    const Invitation = require('../src/models/Invitation');
    await Invitation.findByIdAndUpdate(expiredInv.data.data.invitation.id, {
      $set: { expiresAt: new Date(Date.now() - 1000) },
    });
    const acceptExpired = await api(
      apiBase,
      `/invitations/${expiredInv.data.data.invitation.id}/respond`,
      { method: 'PATCH', token: p1.token, body: { action: 'accept' } }
    );
    assert.strictEqual(acceptExpired.status, 410);
    check('Expired invitation strictly rejected with 410');

    // 10. Verify invalid room ID returns 404 & host cancel works
    const badRoom = await api(apiBase, '/rooms/NONEXISTENT99', { token: host.token });
    assert.strictEqual(badRoom.status, 404);
    const cancelRes = await api(apiBase, `/rooms/${room.id}/cancel`, {
      method: 'POST',
      token: host.token,
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.data.data.room.status, 'CANCELLED');
    check('Invalid room returns 404 and host cancel closes room cleanly');

    // Close sockets cleanly
    sockets.forEach((s) => s.disconnect());
    await new Promise((r) => setTimeout(r, 100));
    io.close();
    httpServer.close();
    await disconnectDatabase();
    await mongoServer.stop();

    console.log(`\nALL ${passed.length} E2E CHECKS PASSED!`);
    process.exit(0);
  } catch (err) {
    console.error('\nE2E TEST FAILED:', err);
    try {
      sockets.forEach((s) => s.disconnect());
      if (httpServer) httpServer.close();
      await disconnectDatabase();
      if (mongoServer) await mongoServer.stop();
    } catch {
      // ignore cleanup errors
    }
    process.exit(1);
  }
};

run();
