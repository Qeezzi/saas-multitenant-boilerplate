import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { tenantAls } from './tenant-als';

@Injectable()
export class TenantContextService {
  getTenantIdOrThrow() {
    const store = tenantAls.getStore();
    const tenantId = store?.tenantId;
    if (!tenantId)
      throw new InternalServerErrorException('Tenant context is missing');
    return tenantId;
  }

  getUserId() {
    return tenantAls.getStore()?.userId;
  }
}

