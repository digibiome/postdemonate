import { prisma } from '../libraries/globals';
import { AcknowledgementStatus } from '@prisma/client';

export async function open(partnershipId: number) {
  return (
    (await prisma.acknowledgement.findFirst({
      where: {
        partnershipId: partnershipId,
        status: AcknowledgementStatus.OPEN,
      },
    })) || (await prisma.acknowledgement.create({ data: { partnershipId: partnershipId } }))
  );
}
export async function create() {}
export async function close() {}
export async function notify() {}
