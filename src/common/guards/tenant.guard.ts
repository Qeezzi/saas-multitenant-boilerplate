import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { tenantAls } from '../tenant/tenant-als';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & any>();
    const userId = req.user?.userId as string | undefined;
    if (!userId) throw new UnauthorizedException();

    const headerValue =
      (req.headers?.['x-tenant-id'] as string | undefined) ??
      (req.headers?.['X-Tenant-Id'] as unknown as string | undefined);
    const tenantId = headerValue?.trim();
    if (!tenantId) throw new ForbiddenException('X-Tenant-Id header required');

    const membership = await this.prisma.tenantMember.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId,
        },
      },
      select: { role: true },
    });
    if (!membership) throw new ForbiddenException('Not a member of tenant');

    const store = tenantAls.getStore();
    if (store) {
      store.tenantId = tenantId;
      store.userId = userId;
    }

    req.tenantId = tenantId;
    req.tenantRole = membership.role;

    return true;
  }
}

