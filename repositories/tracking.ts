import { TrackingStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';

interface CreateTrackingDTO {
  userId: string;
  donationTag: string;
  status: TrackingStatus;
  timezone: string;
}
export async function createTrackingWithClient(
  tx: TransactionClient,
  { userId, donationTag, status, timezone }: CreateTrackingDTO,
) {
  return await tx.tracking.upsert({
    where: { tracker: { userId, donationTag } },
    update: { status, timezone },
    create: { userId, donationTag, status, timezone },
  });
}
export async function createTracking(input: CreateTrackingDTO) {
  return await createTrackingWithClient(prisma, input);
}
export async function updateTrackingStatusWithClient(
  tx: TransactionClient,
  ids: number[],
  status: TrackingStatus,
) {
  if (ids.length === 0) return;
  await tx.tracking.updateMany({
    where: {
      id: {
        in: ids,
      },
    },
    data: {
      status,
    },
  });
}
export async function updateTrackingStatus(ids: number[], status: TrackingStatus) {
  return await updateTrackingStatusWithClient(prisma, ids, status);
}
interface DeleteTrackingDTO {
  userId: string;
  donationTag: string;
}
export async function deleteTrackingWithClient(
  tx: TransactionClient,
  { userId, donationTag }: DeleteTrackingDTO,
) {
  return await tx.tracking.delete({
    where: {
      tracker: {
        userId: userId,
        donationTag: donationTag,
      },
    },
    select: {
      id: true,
    },
  });
}
export async function deleteTracking(input: DeleteTrackingDTO) {
  return await deleteTrackingWithClient(prisma, input);
}
