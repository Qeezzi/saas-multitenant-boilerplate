import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantRole } from '@prisma/client';
import { TENANT_ROLES_KEY } from './tenant-roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<TenantRole[]>(
      TENANT_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!roles?.length) return true;

    const req = context.switchToHttp().getRequest<Request & any>();
    const role = req.tenantRole as TenantRole | undefined;
    if (!role) throw new ForbiddenException('Tenant role missing');

    if (!roles.includes(role)) throw new ForbiddenException('Insufficient role');
    return true;
  }
}

