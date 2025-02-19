interface Donation {
  partnershipId: number;
}
export async function open(partnershipId: number) {}
export async function append(donation: Donation) {
  const ack = await open(donation.partnershipId);
  // attach ack id to donation
}
export async function create() {}
export async function close() {}
export async function notify() {}
