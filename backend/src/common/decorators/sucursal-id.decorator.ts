import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const SucursalId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ sucursalId?: string }>();
    return request.sucursalId;
  },
);
