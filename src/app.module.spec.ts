import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from './app.module';
import { LoginUseCase } from './modules/auth/application/use-cases/login.use-case';

describe('AppModule', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('bootstraps application lifecycle', () => {
    expect(app).toBeDefined();
  });

  it('resolves LoginUseCase with wired auth infrastructure', () => {
    expect(app.get(LoginUseCase)).toBeDefined();
  });
});
