import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { tenantAls } from './tenant-als';

@Injectable()
export class TenantAlsMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    tenantAls.run({}, () => next());
  }
}

