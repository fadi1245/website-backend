
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { S3Service } from '../../shared/utils/S3.service';
import { PrismaService } from '../../database/prisma.service';
import { UtilityService } from '../../shared/services/utility.service';

import {
  CreateWebDto,
  UpdateInstallerDto,
  UploadInstallerDto,
} from './dtos/erp-details.dto';

import { validateInstallerFile } from '../../shared/utils/installer-validation';

@Injectable()
export class ErpDetailsService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly prisma: PrismaService,
    private readonly utilityService: UtilityService,
  ) {}

  /**
   * Upload the single current ERP installer.
   * An existing installer must be deleted before uploading a replacement.
   */
  async uploadInstaller(
    file: Express.Multer.File,
    dto: UploadInstallerDto,
  ) {
    // Enforce the single-installer rule at the backend level.
    const existingInstaller =
      await this.prisma.eRPInstallerRelease.findFirst({
        select: { id: true },
      });

    if (existingInstaller) {
      throw new ConflictException({
        error: 'installer_already_exists',
        message:
          'An installer already exists. Delete the current installer before uploading a replacement.',
      });
    }

    // 1. Validate installer and calculate checksum.
    const validationResult = await validateInstallerFile(file);

    // 2. Upload installer to S3.
    const fileKey = await this.s3Service.uploadInstallerFromDisk(
      file.path,
    );

    try {
      // 3. Save release record to PostgreSQL.
      const release =
        await this.prisma.eRPInstallerRelease.create({
          data: {
            version: dto.version,
            fileName: file.originalname,
            fileKey,
            sizeBytes: validationResult.sizeBytes,
            checksumSha256: validationResult.checksumSha256,
          },
        });

      return this.utilityService.createResponse(
        'success',
        'ERP installer uploaded successfully',
        { release },
      );
    } catch (error) {
      // 4. DB failed after S3 upload — remove the S3 object.
      try {
        await this.s3Service.deleteObject(fileKey);
      } catch (cleanupError) {
        console.error(
          'Failed to clean up S3 installer after database failure:',
          fileKey,
          cleanupError,
        );
      }

      throw error;
    }
  }

  /**
   * Get the current ERP installer.
   */
  async getInstaller() {
    const installer =
      await this.prisma.eRPInstallerRelease.findFirst({
        orderBy: [
          { uploadedAt: 'desc' },
          { id: 'desc' },
        ],
        select: {
          id: true,
          fileName: true,
          version: true,
          sizeBytes: true,
          uploadedAt: true,
        },
      });

    return this.utilityService.createResponse(
      'success',
      'ERP installer fetched successfully',
      { installer },
    );
  }

  /**
   * Delete the current installer from the database and S3.
   */
  async deleteInstaller() {
    const installer =
      await this.prisma.eRPInstallerRelease.findFirst({
        orderBy: [
          { uploadedAt: 'desc' },
          { id: 'desc' },
        ],
        select: {
          id: true,
          fileKey: true,
        },
      });

    if (!installer) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Installer not found.',
      });
    }

    // 1. Delete installer record from PostgreSQL.
    await this.prisma.eRPInstallerRelease.delete({
      where: {
        id: installer.id,
      },
    });

    // 2. Delete installer file from S3.
    // S3 cleanup failure must not undo the database deletion.
    try {
      await this.s3Service.deleteObject(installer.fileKey);
    } catch (error) {
      console.error(
        'Installer record deleted, but S3 file cleanup failed:',
        installer.fileKey,
        error,
      );
    }

    return this.utilityService.createResponse(
      'success',
      'Installer deleted successfully',
    );
  }

  /**
   * Update only the current installer's version.
   */
  async updateInstaller(
    id: string,
    dto: UpdateInstallerDto,
  ) {
    const installer =
      await this.prisma.eRPInstallerRelease.findUnique({
        where: { id },
      });

    if (!installer) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Installer not found.',
      });
    }

    const updatedInstaller =
      await this.prisma.eRPInstallerRelease.update({
        where: { id },
        data: {
          version: dto.version,
        },
        select: {
          id: true,
          fileName: true,
          version: true,
          sizeBytes: true,
          uploadedAt: true,
        },
      });

    return this.utilityService.createResponse(
      'success',
      'Installer version updated successfully',
      { installer: updatedInstaller },
    );
  }

  /**
   * Generate a temporary public download URL for the current installer.
   */
  async getInstallerDownloadUrl(): Promise<string> {
    const installer =
      await this.prisma.eRPInstallerRelease.findFirst({
        orderBy: [
          { uploadedAt: 'desc' },
          { id: 'desc' },
        ],
        select: {
          fileKey: true,
        },
      });

    if (!installer) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Installer not found.',
      });
    }

    return this.s3Service.getInstallerDownloadUrl(
      installer.fileKey,
    );
  }

  /**
   * Create or update the website link.
   */
  async createWebLink(dto: CreateWebDto) {
    try {
      const WebLink = await this.prisma.siteSetting.upsert({
        where: {
          key: 'thijar_web',
        },
        create: {
          key: 'thijar_web',
          value: dto.WebLink,
        },
        update: {
          value: dto.WebLink,
        },
      });

      return this.utilityService.createResponse(
        'success',
        'Web link saved successfully',
        { WebLink },
      );
    } catch (error) {
      console.error('Failed to save web link:', error);

      throw new InternalServerErrorException(
        'Failed to save web link',
      );
    }
  }

  /**
   * Get the configured website link.
   * Used by both public and admin endpoints.
   */
  async getWebLink() {
    const webLink = await this.prisma.siteSetting.findUnique({
      where: {
        key: 'thijar_web',
      },
      select: {
        value: true,
        updatedAt: true,
      },
    });

    if (!webLink) {
      throw new NotFoundException({
        error: 'not_found',
        message: 'Web link not found.',
      });
    }

    return this.utilityService.createResponse(
      'success',
      'Web link retrieved successfully',
      {
        webLink: webLink.value,
        updatedAt: webLink.updatedAt,
      },
    );
  }
}
 