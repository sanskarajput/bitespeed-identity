import { Prisma } from "../generated/prisma/client.js";
import prisma from "../utils/prismaClient.js";

type Contact = Awaited<ReturnType<typeof prisma.contact.findFirstOrThrow>>;

export class ContactRepository {
  /**
   * Find all non-deleted contacts matching email OR phoneNumber.
   */
  async findByEmailOrPhone(
    email?: string | null,
    phoneNumber?: string | null
  ): Promise<Contact[]> {
    const conditions: Prisma.ContactWhereInput[] = [];

    if (email) conditions.push({ email });
    if (phoneNumber) conditions.push({ phoneNumber });

    if (conditions.length === 0) return [];

    return prisma.contact.findMany({
      where: {
        OR: conditions,
        deletedAt: null,
      },
      orderBy: { createdAt: "asc" },
    });
  }

  /**
   * Find all contacts belonging to a cluster identified by a primary contact id.
   * This includes the primary itself and all contacts whose linkedId = primaryId.
   */
  async findClusterByPrimaryId(primaryId: number): Promise<Contact[]> {
    return prisma.contact.findMany({
      where: {
        OR: [{ id: primaryId }, { linkedId: primaryId }],
        deletedAt: null,
      },
      orderBy: { createdAt: "asc" },
    });
  }

  /**
   * Create a new primary contact.
   */
  async createPrimary(
    email?: string | null,
    phoneNumber?: string | null
  ): Promise<Contact> {
    return prisma.contact.create({
      data: {
        email: email ?? null,
        phoneNumber: phoneNumber ?? null,
        linkPrecedence: "primary",
      },
    });
  }

  /**
   * Create a new secondary contact linked to a primary.
   */
  async createSecondary(
    linkedId: number,
    email?: string | null,
    phoneNumber?: string | null
  ): Promise<Contact> {
    return prisma.contact.create({
      data: {
        email: email ?? null,
        phoneNumber: phoneNumber ?? null,
        linkedId,
        linkPrecedence: "secondary",
      },
    });
  }

  /**
   * Demote a primary contact to secondary, linking it under a new primary.
   */
  async demoteToSecondary(
    contactId: number,
    newPrimaryId: number
  ): Promise<Contact> {
    return prisma.contact.update({
      where: { id: contactId },
      data: {
        linkedId: newPrimaryId,
        linkPrecedence: "secondary",
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Re-link all secondary contacts of an old primary to point to the new primary.
   */
  async relinkSecondaries(
    oldPrimaryId: number,
    newPrimaryId: number
  ): Promise<void> {
    await prisma.contact.updateMany({
      where: {
        linkedId: oldPrimaryId,
        deletedAt: null,
      },
      data: {
        linkedId: newPrimaryId,
        updatedAt: new Date(),
      },
    });
  }
}