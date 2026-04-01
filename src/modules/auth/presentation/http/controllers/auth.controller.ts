import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../../../common/decorators/current-user.decorator';
import { JwtAccessGuard } from '../../../../../common/guards/jwt-access.guard';
import { GetMeInput } from '../../../application/dto/get-me.input';
import { LoginInput } from '../../../application/dto/login.input';
import { LogoutInput } from '../../../application/dto/logout.input';
import { RefreshTokenInput } from '../../../application/dto/refresh-token.input';
import { GetMeUseCase } from '../../../application/use-cases/get-me.use-case';
import { LoginUseCase } from '../../../application/use-cases/login.use-case';
import { LogoutUseCase } from '../../../application/use-cases/logout.use-case';
import { RefreshTokenUseCase } from '../../../application/use-cases/refresh-token.use-case';
import { LoginRequestDto } from '../dto/login.request';
import { LogoutRequestDto } from '../dto/logout.request';
import { RefreshTokenRequestDto } from '../dto/refresh-token.request';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getMeUseCase: GetMeUseCase,
  ) {}

  @Post('login')
  @ApiOperation({ summary: 'Đăng nhập' })
  async login(@Body() dto: LoginRequestDto) {
    return this.loginUseCase.execute(new LoginInput(dto.email, dto.password));
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Làm mới access token' })
  async refresh(@Body() dto: RefreshTokenRequestDto) {
    return this.refreshTokenUseCase.execute(new RefreshTokenInput(dto.refreshToken));
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Đăng xuất (thu hồi refresh token)' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã đăng xuất' })
  async logout(@Body() dto: LogoutRequestDto): Promise<void> {
    await this.logoutUseCase.execute(new LogoutInput(dto.refreshToken));
  }

  @Get('me')
  @UseGuards(JwtAccessGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Thông tin user hiện tại' })
  async me(@CurrentUser('userId') userId: string) {
    return this.getMeUseCase.execute(new GetMeInput(userId));
  }
}
