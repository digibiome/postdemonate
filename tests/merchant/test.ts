import { prisma } from '@/libraries/globals';

export async function partner() {
  return await prisma.merchant.findFirstOrThrow({
    where: {
      tag: 'BESCO',
    },
    select: {
      id: true,
      tag: true,
      remittanceDue: true,
      partnerships: {
        select: {
          id: true,
          campaign: {
            select: {
              tag: true,
              charity: {
                select: {
                  tag: true,
                },
              },
            },
          },
          service: {
            select: {
              tag: true,
              tagVersion: true,
            },
          },
        },
      },
    },
  });
}
