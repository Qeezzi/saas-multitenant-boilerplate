import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantContextService } from '../../common/tenant/tenant-context.service';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantCtx: TenantContextService,
  ) {}

  list() {
    const tenantId = this.tenantCtx.getTenantIdOrThrow();
    return this.prisma.project.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(id: string) {
    const tenantId = this.tenantCtx.getTenantIdOrThrow();
    const project = await this.prisma.project.findFirst({
      where: { id, tenantId },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  create(name: string) {
    const tenantId = this.tenantCtx.getTenantIdOrThrow();
    return this.prisma.project.create({ data: { name, tenantId } });
  }

  async update(id: string, name?: string) {
    const tenantId = this.tenantCtx.getTenantIdOrThrow();
    try {
      return await this.prisma.project.update({
        where: { id, tenantId },
        data: { ...(name ? { name } : {}) },
      });
    } catch {
      throw new NotFoundException('Project not found');
    }
  }

  async remove(id: string) {
    const tenantId = this.tenantCtx.getTenantIdOrThrow();
    try {
      await this.prisma.project.delete({ where: { id, tenantId } });
      return { ok: true };
    } catch {
      throw new NotFoundException('Project not found');
    }
  }
}

