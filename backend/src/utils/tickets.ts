import { randomBytes } from 'crypto';

export function generateTicketNumber() {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  return `SF-${date}-${suffix}`;
}
