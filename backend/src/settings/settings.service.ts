import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get the current shop settings. Automatically creates default record if not yet created.
   */
  async getSettings() {
    let settings = await this.prisma.shopSetting.findUnique({
      where: { id: 'default' },
    });

    if (!settings) {
      settings = await this.prisma.shopSetting.create({
        data: {
          id: 'default',
          shopName: 'PRO SHOP Mobile & Electronics',
          phone: '+92 300 0000000',
          email: 'info@proshop.pk',
          address: 'Shop # 12, Mobile Plaza, Pakistan',
          currency: 'PKR',
          timezone: 'Asia/Karachi',
          receiptHeader: 'Thank you for choosing PRO SHOP!',
          receiptFooter:
            'Warranty claims require this original invoice. Mobile phones once sold are non-refundable.',
          invoicePrefix: 'INV-',
          repairTicketPrefix: 'REP-',
          logoUrl: null,
        },
      });
      this.logger.log('Initialized default shop settings in database');
    }

    return settings;
  }

  /**
   * Update shop settings in the database.
   */
  async updateSettings(dto: UpdateSettingsDto) {
    const dataToUpdate: any = {};

    if (dto.shopName !== undefined) dataToUpdate.shopName = dto.shopName.trim();
    if (dto.phone !== undefined) dataToUpdate.phone = dto.phone.trim();
    if (dto.email !== undefined) dataToUpdate.email = dto.email.trim();
    if (dto.address !== undefined) dataToUpdate.address = dto.address.trim();
    if (dto.currency !== undefined) dataToUpdate.currency = dto.currency.trim();
    if (dto.timezone !== undefined) dataToUpdate.timezone = dto.timezone.trim();
    if (dto.receiptHeader !== undefined) dataToUpdate.receiptHeader = dto.receiptHeader.trim();
    if (dto.receiptFooter !== undefined) dataToUpdate.receiptFooter = dto.receiptFooter.trim();
    if (dto.invoicePrefix !== undefined) dataToUpdate.invoicePrefix = dto.invoicePrefix.trim();
    if (dto.repairTicketPrefix !== undefined)
      dataToUpdate.repairTicketPrefix = dto.repairTicketPrefix.trim();
    if (dto.logoUrl !== undefined) dataToUpdate.logoUrl = dto.logoUrl ? dto.logoUrl.trim() : null;

    const updated = await this.prisma.shopSetting.upsert({
      where: { id: 'default' },
      update: dataToUpdate,
      create: {
        id: 'default',
        shopName: dto.shopName?.trim() || 'PRO SHOP Mobile & Electronics',
        phone: dto.phone?.trim() || '+92 300 0000000',
        email: dto.email?.trim() || 'info@proshop.pk',
        address: dto.address?.trim() || 'Shop # 12, Mobile Plaza, Pakistan',
        currency: dto.currency?.trim() || 'PKR',
        timezone: dto.timezone?.trim() || 'Asia/Karachi',
        receiptHeader: dto.receiptHeader?.trim() || 'Thank you for choosing PRO SHOP!',
        receiptFooter:
          dto.receiptFooter?.trim() ||
          'Warranty claims require this original invoice. Mobile phones once sold are non-refundable.',
        invoicePrefix: dto.invoicePrefix?.trim() || 'INV-',
        repairTicketPrefix: dto.repairTicketPrefix?.trim() || 'REP-',
        logoUrl: dto.logoUrl ? dto.logoUrl.trim() : null,
      },
    });

    this.logger.log(`Shop settings updated successfully in database: ${updated.shopName}`);
    return updated;
  }
}
