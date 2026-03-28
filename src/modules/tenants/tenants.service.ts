import { Injectable } from '@nestjs/common';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async createTenant(userId: string, name: string) {
    return this.prisma.tenant.create({
      data: {
        name,
        members: {
          create: {
            userId,
            role: TenantRole.OWNER,
          },
        },
      },
      select: { id: true, name: true, createdAt: true },
    });
  }
}

