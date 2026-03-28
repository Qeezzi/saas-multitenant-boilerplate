import { AsyncLocalStorage } from 'async_hooks';

export type TenantStore = {
  tenantId?: string;
  userId?: string;
};

export const tenantAls = new AsyncLocalStorage<TenantStore>();

