import { SetMetadata } from '@nestjs/common';
export const OWNERSHIP_KEY = 'ownership_resource';
export type OwnershipResource = 'booking' | 'product' | 'slot' | 'point';
export const OwnershipCheck = (resource: OwnershipResource) => SetMetadata(OWNERSHIP_KEY, resource);
