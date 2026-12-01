import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class ChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'], { message: 'role debe ser user o assistant' })
  role!: 'user' | 'assistant';

  @ApiProperty()
  @IsString()
  @MaxLength(4000)
  text!: string;
}

export class ChatDto {
  @ApiProperty({ example: '¿Qué productos tienen poco stock?' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'message debe ser un texto' })
  @IsNotEmpty({ message: 'message es obligatorio' })
  @MaxLength(500, { message: 'message no puede superar los 500 caracteres' })
  message!: string;

  @ApiPropertyOptional({
    type: [ChatMessageDto],
    description:
      'Mensajes anteriores de la conversación. El servidor no guarda estado.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  history?: ChatMessageDto[];
}
