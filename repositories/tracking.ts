import { TrackingStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';

interface CreateTrackingDTO {
  userId: string;
  donationTag: string;
  status: TrackingStatus;
  timezone: string;
}
export async function createTrackingWithClient(
  client: Database,
  { userId, donationTag, status, timezone }: CreateTrackingDTO,
) {
  return await client.tracking.upsert({
    where: { tracker: { userId, donationTag } },
    update: { status, timezone },
    create: { userId, donationTag, status, timezone },
  });
}
export async function updateTrackingStatusWithClient(
  client: Database,
  ids: number[],
  status: TrackingStatus,
) {
  if (ids.length === 0) return;
  await client.tracking.updateMany({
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
export async function deleteTrackingWithClient(
  client: Database,
  { userId, donationTag }: DeleteTrackingDTO,
) {
  return await client.tracking.delete({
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
