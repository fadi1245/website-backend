import type { Prisma } from '@prisma/client';

export const ERP_INSTALLER_ORDER_BY: Prisma.ERPInstallerReleaseOrderByWithRelationInput[] =
  [
    { uploadedAt: 'desc' },
    { id: 'desc' },
  ];

export const THIJAR_WEB_SETTING_KEY = 'thijar_web';