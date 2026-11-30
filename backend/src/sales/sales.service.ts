import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllSales() {
    return this.prisma.sale.findMany({
      include: {
        customer: true,
        user: { select: { id: true, name: true } },
        items: {
          include: {
            product: true,
            imeiRecord: true,
          },
        },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getSaleById(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        customer: true,
        user: { select: { id: true, name: true, phone: true } },
        items: {
          include: {
            product: true,
            imeiRecord: true,
          },
        },
        payments: true,
      },
    });
    if (!sale) throw new NotFoundException('Sale invoice not found');
    return sale;
  }

  async createSale(
    data: {
      customerId?: string;
      items: {
        productId: string;
        imeiRecordId?: string;
        quantity: number;
        unitPrice: number;
        totalDiscount?: number;
      }[];
      discountAmount?: number;
      paidAmount: number;
      paymentMethod: string;
      notes?: string;
    },
    userId?: string,
  ) {
    if (!data.items || data.items.length === 0) {
      throw new BadRequestException('Shopping cart cannot be empty.');
    }

    return this.prisma.$transaction(
      async (tx) => {
      // 1. Calculate totals and verify items
      let subtotal = 0;
      let totalCost = 0;

      const preparedItems: any[] = [];

      for (const item of data.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });
        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found.`);
        }

        let unitCost = Number(product.purchaseCost);

        // If IMEI tracked
        if (product.isTrackedByImei && item.imeiRecordId) {
          const imeiRecord = await tx.imeiRecord.findUnique({
            where: { id: item.imeiRecordId },
          });
          if (!imeiRecord || imeiRecord.status !== 'AVAILABLE') {
            throw new BadRequestException(`Device IMEI ${imeiRecord?.imei || ''} is no longer available.`);
          }
          unitCost = Number(imeiRecord.purchaseCost);
        } else if (product.currentStock < item.quantity) {
          throw new BadRequestException(`Insufficient stock for "${product.name}". Available: ${product.currentStock}`);
        }

        const itemSubtotal = item.unitPrice * item.quantity;
        const discount = item.totalDiscount || 0;
        const totalPrice = itemSubtotal - discount;
        const grossProfit = totalPrice - (unitCost * item.quantity);

        subtotal += itemSubtotal;
        totalCost += unitCost * item.quantity;

        preparedItems.push({
          productId: item.productId,
          imeiRecordId: item.imeiRecordId || null,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          unitCost,
          totalDiscount: discount,
          totalPrice,
          grossProfit,
        });
      }

      const totalDiscount = data.discountAmount || 0;
      const netAmount = subtotal - totalDiscount;
      const paidAmount = data.paidAmount || 0;
      const balanceAmount = Math.max(0, netAmount - paidAmount);
      const changeAmount = Math.max(0, paidAmount - netAmount);

      // 2. Generate unique invoice number
      const invoiceCount = await tx.sale.count();
      const invoiceNumber = `INV-${1000 + invoiceCount + 1}`;

      const activeUserId = userId || (await tx.user.findFirst({ select: { id: true } }))?.id;

      // 3. Create Sale record
      const sale = await tx.sale.create({
        data: {
          invoiceNumber,
          customerId: data.customerId || null,
          subtotal,
          discountAmount: totalDiscount,
          netAmount,
          paidAmount,
          changeAmount,
          balanceAmount,
          paymentMethod: data.paymentMethod as any,
          status: 'COMPLETED',
          notes: data.notes || null,
          userId: activeUserId!,
        },
      });

      // 4. Create Sale Items and deduct stock
      for (const pItem of preparedItems) {
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            productId: pItem.productId,
            imeiRecordId: pItem.imeiRecordId,
            quantity: pItem.quantity,
            unitPrice: pItem.unitPrice,
            unitCost: pItem.unitCost,
            totalDiscount: pItem.totalDiscount,
            totalPrice: pItem.totalPrice,
            grossProfit: pItem.grossProfit,
          },
        });

        // Deduct inventory
        await tx.product.update({
          where: { id: pItem.productId },
          data: { currentStock: { decrement: pItem.quantity } },
        });

        // Update IMEI record status if tracked
        if (pItem.imeiRecordId) {
          await tx.imeiRecord.update({
            where: { id: pItem.imeiRecordId },
            data: {
              status: 'SOLD',
              saleDate: new Date(),
              sellingPrice: pItem.unitPrice,
            },
          });
        }

        // Record stock movement
        await tx.stockMovement.create({
          data: {
            productId: pItem.productId,
            type: 'SALE',
            quantity: -pItem.quantity,
            costPerUnit: pItem.unitCost,
            referenceType: 'SALE',
            referenceId: sale.id,
            reason: `Sold on invoice ${invoiceNumber}`,
            userId: activeUserId!,
          },
        });
      }

      // 5. Record payment
      if (paidAmount > 0) {
        await tx.salePayment.create({
          data: {
            saleId: sale.id,
            customerId: data.customerId || null,
            amount: paidAmount,
            paymentMethod: data.paymentMethod as any,
          },
        });
      }

      // 6. Update Customer balance if credit sale
      if (data.customerId) {
        await tx.customer.update({
          where: { id: data.customerId },
          data: {
            totalPurchases: { increment: netAmount },
            totalPayments: { increment: paidAmount },
            currentBalance: { increment: balanceAmount },
          },
        });
      }

      return this.prisma.sale.findUnique({
        where: { id: sale.id },
        include: {
          customer: true,
          items: { include: { product: true, imeiRecord: true } },
          payments: true,
        },
      });
    }, {
      timeout: 20000,
      maxWait: 10000,
    });
  }

  async quickScanSale(
    data: {
      code: string;
      quantity?: number;
      paymentMethod?: string;
      customerId?: string;
    },
    userId?: string,
  ) {
    const code = data.code.trim();
    const qty = Math.max(1, data.quantity || 1);
    const paymentMethod = data.paymentMethod || 'CASH';

    // 1. Check if it's an IMEI
    let product: any = null;
    let imeiRecord: any = null;

    const foundImei = await this.prisma.imeiRecord.findUnique({
      where: { imei: code },
      include: { product: true },
    });

    if (foundImei) {
      if (foundImei.status !== 'AVAILABLE') {
        throw new BadRequestException(`Device IMEI ${code} is already marked as ${foundImei.status}. Cannot sell.`);
      }
      product = foundImei.product;
      imeiRecord = foundImei;
    } else {
      // 2. Lookup by barcode or SKU
      product = await this.prisma.product.findFirst({
        where: {
          isActive: true,
          OR: [{ barcode: code }, { sku: code }],
        },
      });
    }

    if (!product) {
      throw new NotFoundException(`No product found with barcode or IMEI: "${code}".`);
    }

    if (!imeiRecord && product.currentStock < qty) {
      throw new BadRequestException(`Insufficient stock for "${product.name}". Available stock: ${product.currentStock}`);
    }

    const unitPrice = Number(product.sellingPrice);

    return this.createSale(
      {
        customerId: data.customerId,
        items: [
          {
            productId: product.id,
            imeiRecordId: imeiRecord?.id,
            quantity: qty,
            unitPrice,
          },
        ],
        paidAmount: unitPrice * qty,
        paymentMethod,
        notes: `Quick scanner sale (${code})`,
      },
      userId,
    );
  }

  async createManualSale(
    data: {
      productId?: string;
      customProductName?: string;
      quantity?: number;
      sellingPrice: number;
      purchaseCost?: number;
      paymentMethod?: string;
      paidAmount?: number;
      customerId?: string;
      customerName?: string;
      customerPhone?: string;
      saleDate?: string | Date;
      notes?: string;
    },
    userId?: string,
  ) {
    if (!data.productId && !data.customProductName?.trim()) {
      throw new BadRequestException('Product name or selected product is required.');
    }

    const sellingPrice = Number(data.sellingPrice);
    if (isNaN(sellingPrice) || sellingPrice < 0) {
      throw new BadRequestException('Valid selling price is required.');
    }

    const quantity = Math.max(1, Number(data.quantity) || 1);
    const subtotal = sellingPrice * quantity;
    const paymentMethod = data.paymentMethod || 'CASH';
    const paidAmount = data.paidAmount !== undefined ? Number(data.paidAmount) : subtotal;
    const balanceAmount = Math.max(0, subtotal - paidAmount);
    const changeAmount = Math.max(0, paidAmount - subtotal);
    const createdAt = data.saleDate ? new Date(data.saleDate) : new Date();

    return this.prisma.$transaction(
      async (tx) => {
        // 1. Resolve or create customer if provided
        let customerId = data.customerId || null;
        if (!customerId && data.customerPhone?.trim()) {
          const phone = data.customerPhone.trim();
          let cust = await tx.customer.findUnique({ where: { phone } });
          if (!cust) {
            cust = await tx.customer.create({
              data: {
                name: data.customerName?.trim() || `Customer ${phone.slice(-4)}`,
                phone,
              },
            });
          }
          customerId = cust.id;
        }

        // 2. Resolve Product
        let product: any = null;
        let unitCost = Number(data.purchaseCost || 0);

        if (data.productId) {
          product = await tx.product.findUnique({ where: { id: data.productId } });
          if (!product) {
            throw new NotFoundException('Selected product not found.');
          }
          if (data.purchaseCost === undefined || data.purchaseCost === null || isNaN(Number(data.purchaseCost))) {
            unitCost = Number(product.purchaseCost);
          }
        } else {
          // Custom product name
          const customName = data.customProductName!.trim();
          product = await tx.product.findFirst({
            where: { name: { equals: customName, mode: 'insensitive' } },
          });

          if (!product) {
            let category = await tx.category.findFirst({
              where: { name: 'General Accessories' },
            });
            if (!category) {
              category = await tx.category.findFirst();
            }
            if (!category) {
              category = await tx.category.create({
                data: { name: 'General Accessories', description: 'General & Miscellaneous Items' },
              });
            }

            const sku = `SKU-M-${Date.now().toString().slice(-6)}`;
            product = await tx.product.create({
              data: {
                name: customName,
                sku,
                categoryId: category.id,
                purchaseCost: unitCost,
                sellingPrice,
                currentStock: 0,
                minStockLevel: 0,
                isTrackedByImei: false,
              },
            });
          } else if (data.purchaseCost === undefined || data.purchaseCost === null || isNaN(Number(data.purchaseCost))) {
            unitCost = Number(product.purchaseCost);
          }
        }

        const grossProfit = (sellingPrice - unitCost) * quantity;
        const invoiceCount = await tx.sale.count();
        const invoiceNumber = `INV-${1000 + invoiceCount + 1}`;
        const activeUserId = userId || (await tx.user.findFirst({ select: { id: true } }))?.id;

        // 3. Create Sale record
        const sale = await tx.sale.create({
          data: {
            invoiceNumber,
            customerId,
            subtotal,
            discountAmount: 0,
            netAmount: subtotal,
            paidAmount,
            changeAmount,
            balanceAmount,
            paymentMethod: paymentMethod as any,
            status: 'COMPLETED',
            notes: data.notes?.trim() || 'Manual counter sale',
            userId: activeUserId!,
            createdAt,
            updatedAt: createdAt,
          },
        });

        // 4. Create SaleItem
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            productId: product.id,
            quantity,
            unitPrice: sellingPrice,
            unitCost,
            totalDiscount: 0,
            totalPrice: subtotal,
            grossProfit,
            createdAt,
          },
        });

        // 5. If it's a tracked inventory item, decrement stock and record movement
        if (data.productId || product.currentStock > 0) {
          await tx.product.update({
            where: { id: product.id },
            data: { currentStock: { decrement: quantity } },
          });

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: 'SALE',
              quantity: -quantity,
              costPerUnit: unitCost,
              referenceType: 'SALE',
              referenceId: sale.id,
              reason: `Manual sale on invoice ${invoiceNumber}`,
              userId: activeUserId!,
              createdAt,
            },
          });
        }

        // 6. Record payment
        if (paidAmount > 0) {
          await tx.salePayment.create({
            data: {
              saleId: sale.id,
              customerId,
              amount: paidAmount,
              paymentMethod: paymentMethod as any,
              createdAt,
            },
          });
        }

        // 7. Update customer balance if credit sale
        if (customerId && balanceAmount > 0) {
          await tx.customer.update({
            where: { id: customerId },
            data: {
              totalPurchases: { increment: subtotal },
              totalPayments: { increment: paidAmount },
              currentBalance: { increment: balanceAmount },
            },
          });
        }

        return tx.sale.findUnique({
          where: { id: sale.id },
          include: {
            customer: true,
            items: { include: { product: true } },
            payments: true,
          },
        });
      },
      {
        timeout: 20000,
        maxWait: 10000,
      },
    );
  }
}

