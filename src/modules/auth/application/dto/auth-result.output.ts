export class AuthUserOutput {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly isActive: boolean,
  ) {}
}

export class AuthResultOutput {
  constructor(
    public readonly accessToken: string,
    public readonly refreshToken: string,
    public readonly user: AuthUserOutput,
  ) {}
}
