import { ConflictException, ForbiddenException, NotFoundException, HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common';

export class SlotAlreadyBookedException extends ConflictException {
  constructor(slotId: string) { super(`Slot ${slotId} already booked`); }
}
export class AccessDeniedException extends ForbiddenException {
  constructor(resource: string) { super(`No access to: ${resource}`); }
}
export class ResourceNotFoundException extends NotFoundException {
  constructor(resource: string, id: string) { super(`${resource} ${id} not found`); }
}
export class AccountLockedException extends HttpException {
  constructor(minutes: number) { super(`Too many attempts. Locked for ${minutes} min.`, HttpStatus.TOO_MANY_REQUESTS); }
}
export class InvalidCredentialsException extends UnauthorizedException {
  constructor() { super('Invalid email or password'); }
}
export class TokenRevokedException extends UnauthorizedException {
  constructor() { super('Token revoked. Please login again.'); }
}
