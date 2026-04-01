import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { E2E_SEED_EMAIL, E2E_SEED_PASSWORD, resetAuthE2eState } from '../fixtures/auth.fixture';
import { createTestApp } from './bootstrap-test-app';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    await resetAuthE2eState();
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /api/auth/login rejects invalid credentials', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: E2E_SEED_EMAIL, password: 'WrongPassword999!' })
      .expect(401);
  });

  it('POST /api/auth/login succeeds for seed user', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: E2E_SEED_EMAIL, password: E2E_SEED_PASSWORD })
      .expect(201);

    expect(res.body).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      user: { email: E2E_SEED_EMAIL, isActive: true },
    });
  });

  it('GET /api/auth/me returns current user with Bearer access token', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: E2E_SEED_EMAIL, password: E2E_SEED_PASSWORD })
      .expect(201);

    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken as string}`)
      .expect(200);

    expect(res.body).toMatchObject({
      id: login.body.user.id,
      email: E2E_SEED_EMAIL,
      isActive: true,
    });
  });

  it('POST /api/auth/refresh returns new tokens (rotation)', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: E2E_SEED_EMAIL, password: E2E_SEED_PASSWORD })
      .expect(201);

    const oldRefreshToken = login.body.refreshToken as string;
    const refreshRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: oldRefreshToken })
      .expect(201);

    expect(refreshRes.body.accessToken).toBeDefined();
    expect(refreshRes.body.refreshToken).toBeDefined();
    expect(refreshRes.body.refreshToken).not.toBe(oldRefreshToken);

    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: oldRefreshToken })
      .expect(401);

    const secondRefreshRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: refreshRes.body.refreshToken as string })
      .expect(201);

    expect(secondRefreshRes.body.refreshToken).toBeDefined();
    expect(secondRefreshRes.body.refreshToken).not.toBe(refreshRes.body.refreshToken);
  });

  it('POST /api/auth/logout revokes refresh token', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: E2E_SEED_EMAIL, password: E2E_SEED_PASSWORD })
      .expect(201);

    const refreshToken = login.body.refreshToken as string;

    await request(app.getHttpServer()).post('/api/auth/logout').send({ refreshToken }).expect(204);

    await request(app.getHttpServer()).post('/api/auth/refresh').send({ refreshToken }).expect(401);
  });
});
