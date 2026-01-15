import { TrackingStatus } from '@/database/resources/enums';
import { prisma } from '@/libraries/prisma';

interface CreateTrackingDTO {
  userId: string;
  donationTag: string;
  status: TrackingStatus;
  timezone: string;
}
export async function createTracking({ userId, donationTag, status, timezone }: CreateTrackingDTO) {
  return await prisma.tracking.upsert({
    where: { tracker: { userId, donationTag } },
    update: { status, timezone },
    create: { userId, donationTag, status, timezone },
  });
}
export async function updateTrackingStatus(ids: number[], status: TrackingStatus) {
  if (ids.length === 0) return;
  await prisma.tracking.updateMany({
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
interface DeleteTrackingDTO {
  userId: string;
  donationTag: string;
}
export async function deleteTracking({ userId, donationTag }: DeleteTrackingDTO) {
  const tracking = await prisma.tracking.delete({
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
