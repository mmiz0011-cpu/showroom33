import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthenticatedUser {
  sub: string;
  email?: string;
  role: 'SELLER' | 'FRANCHISEE' | 'ADMIN';
  entityId?: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser | undefined;

    if (!user) {
      throw new Error('CurrentUser: request.user отсутствует');
    }

    if (data !== undefined) {
      return user[data];
    }

    return user;
  },
);
