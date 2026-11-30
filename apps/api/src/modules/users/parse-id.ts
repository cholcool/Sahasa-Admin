import { BadRequestException } from '@nestjs/common';

/** Route param → BIGINT id (400 for anything that is not a positive integer) */
export function parseId(value: string): bigint {
  if (!/^[1-9]\d{0,19}$/.test(value)) throw new BadRequestException('รหัสไม่ถูกต้อง');
  return BigInt(value);
}
