import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

const runE2E = process.env.RUN_E2E_DB === 'true';

(runE2E ? describe : describe.skip)('Tenant isolation (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('TenantA user cannot see TenantB projects', async () => {
    const emailA = `a_${Date.now()}@example.com`;
    const emailB = `b_${Date.now()}@example.com`;
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: emailA, password: 'password123' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: emailB, password: 'password123' })
      .expect(201);

    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: emailA, password: 'password123' })
      .expect(201);
    const tokenA = loginA.body.accessToken as string;
    const cookieA = loginA.headers['set-cookie'];

    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: emailB, password: 'password123' })
      .expect(201);
    const tokenB = loginB.body.accessToken as string;

    const tenantA = await request(app.getHttpServer())
      .post('/tenants')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'TenantA' })
      .expect(201);
    const tenantB = await request(app.getHttpServer())
      .post('/tenants')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'TenantB' })
      .expect(201);

    const tenantAId = tenantA.body.id as string;
    const tenantBId = tenantB.body.id as string;

    const userB = await prisma.user.findUnique({ where: { email: emailB } });
    expect(userB).toBeTruthy();
    await prisma.project.create({
      data: { name: 'B Project', tenantId: tenantBId },
    } as any);

    await request(app.getHttpServer())
      .post('/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Tenant-Id', tenantAId)
      .send({ name: 'A Project' })
      .expect(201);

    const listA = await request(app.getHttpServer())
      .get('/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Tenant-Id', tenantAId)
      .expect(200);
    const names = (listA.body as any[]).map((p) => p.name);
    expect(names).toContain('A Project');
    expect(names).not.toContain('B Project');

    await request(app.getHttpServer())
      .get('/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('X-Tenant-Id', tenantBId)
      .expect(403);

    expect(cookieA).toBeTruthy();
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Cookie', cookieA)
      .expect(201);
  });
});
