import prisma from "../utils/prismaClient.js";
import { ContactRepository } from "../repositories/contact.repository.js";
import type { ConsolidatedContact } from "../types/contact.types.js";

type Contact = Awaited<ReturnType<typeof prisma.contact.findFirstOrThrow>>;

export class IdentityService {
  private readonly contactRepo: ContactRepository;

  constructor() {
    this.contactRepo = new ContactRepository();
  }

  async identify(
    email?: string | null,
    phoneNumber?: string | null
  ): Promise<ConsolidatedContact> {
    // 1. Find all contacts that directly match the incoming email or phoneNumber
    const matchedContacts = await this.contactRepo.findByEmailOrPhone(
      email,
      phoneNumber
    );

    // Case A: No existing contacts → create a brand new primary
    if (matchedContacts.length === 0) {
      const newContact = await this.contactRepo.createPrimary(email, phoneNumber);
      return this.buildResponse(newContact.id, [newContact]);
    }

    // 2. Resolve the root primary IDs for every matched contact
    const primaryIds = new Set<number>();
    for (const contact of matchedContacts) {
      if (contact.linkPrecedence === "primary") {
        primaryIds.add(contact.id);
      } else if (contact.linkedId !== null) {
        primaryIds.add(contact.linkedId);
      }
    }

    // 3. Fetch full clusters for all involved primaries
    const clusterMap = new Map<number, Contact[]>();
    for (const pid of primaryIds) {
      const cluster = await this.contactRepo.findClusterByPrimaryId(pid);
      clusterMap.set(pid, cluster);
    }

    // 4. Determine the true primary (oldest createdAt among all primaries)
    let truePrimaryId: number = -1;
    let oldestDate: Date | null = null;

    for (const [pid, cluster] of clusterMap.entries()) {
      const primaryContact = cluster.find((c) => c.id === pid);
      if (!primaryContact) continue;
      if (oldestDate === null || primaryContact.createdAt < oldestDate) {
        oldestDate = primaryContact.createdAt;
        truePrimaryId = pid;
      }
    }

    // 5. Merge: if there are multiple primaries, demote the newer ones
    if (primaryIds.size > 1) {
      for (const [pid] of clusterMap.entries()) {
        if (pid !== truePrimaryId) {
          // Re-link all secondaries of this old primary to the true primary
          await this.contactRepo.relinkSecondaries(pid, truePrimaryId);
          // Demote the old primary itself
          await this.contactRepo.demoteToSecondary(pid, truePrimaryId);
        }
      }
    }

    // 6. Fetch the final, fully merged cluster
    const finalCluster = await this.contactRepo.findClusterByPrimaryId(truePrimaryId);

    // 7. Check if the incoming request carries NEW information not in the cluster
    const allEmails = new Set(
      finalCluster.map((c) => c.email).filter(Boolean) as string[]
    );
    const allPhones = new Set(
      finalCluster.map((c) => c.phoneNumber).filter(Boolean) as string[]
    );

    const isNewEmail = email && !allEmails.has(email);
    const isNewPhone = phoneNumber && !allPhones.has(phoneNumber);

    if (isNewEmail || isNewPhone) {
      await this.contactRepo.createSecondary(truePrimaryId, email, phoneNumber);
      // Re-fetch after insertion
      const updatedCluster = await this.contactRepo.findClusterByPrimaryId(truePrimaryId);
      return this.buildResponse(truePrimaryId, updatedCluster);
    }

    return this.buildResponse(truePrimaryId, finalCluster);
  }

  /**
   * Build the consolidated contact response from a fully resolved cluster.
   * Primary contact info always appears first in the arrays.
   */
  private buildResponse(
    primaryId: number,
    cluster: Contact[]
  ): ConsolidatedContact {
    const primary = cluster.find((c) => c.id === primaryId);
    const secondaries = cluster.filter((c) => c.id !== primaryId);

    // Deduplicated ordered arrays — primary values come first
    const emails: string[] = [];
    const phoneNumbers: string[] = [];
    const secondaryContactIds: number[] = [];

    if (primary?.email) emails.push(primary.email);
    if (primary?.phoneNumber) phoneNumbers.push(primary.phoneNumber);

    for (const contact of secondaries) {
      secondaryContactIds.push(contact.id);
      if (contact.email && !emails.includes(contact.email)) {
        emails.push(contact.email);
      }
      if (contact.phoneNumber && !phoneNumbers.includes(contact.phoneNumber)) {
        phoneNumbers.push(contact.phoneNumber);
      }
    }

    return {
      primaryContatctId: primaryId,
      emails,
      phoneNumbers,
      secondaryContactIds,
    };
  }
}