import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class ContactRequestDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @MaxLength(120)
  subject!: string;

  @IsString()
  @MaxLength(2000)
  message!: string;
}
