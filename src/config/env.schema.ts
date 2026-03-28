import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class EnvSchema {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  APP_PORT!: number;

  @IsString()
  @IsIn(['development', 'test', 'production'])
  NODE_ENV!: 'development' | 'test' | 'production';

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_SECRET!: string;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  JWT_ACCESS_TTL_SECONDS!: number;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  JWT_REFRESH_TTL_SECONDS!: number;

  @IsString()
  @IsNotEmpty()
  COOKIE_REFRESH_NAME!: string;

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  COOKIE_SECURE!: boolean;
}
