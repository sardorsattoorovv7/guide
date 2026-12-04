import type { Tour } from './catalog';
import { whole } from './catalog';
import { InputError } from './validation';
export type QuoteSelection = { people: number; serviceDays: number; transport: boolean; tickets: boolean; meals: boolean };
export function calculateQuote(tour: Tour, value: QuoteSelection) {
  const people = whole(value.people, 1, 100), serviceDays = whole(value.serviceDays, 1, tour.duration);
  if (![value.transport, value.tickets, value.meals].every(v => typeof v === 'boolean')) throw new InputError('invalid');
  if ((value.transport && !tour.extras.transport) || (value.tickets && !tour.extras.tickets) || (value.meals && !tour.extras.meals)) throw new InputError('invalid');
  const transportDaily = tour.extras.transportRates[people <= 3 ? 0 : people <= 6 ? 1 : 2];
  const base = tour.priceCents * people;
  const transport = value.transport ? transportDaily * serviceDays : 0;
  const tickets = value.tickets ? tour.extras.ticketCents * people * serviceDays : 0;
  const meals = value.meals ? tour.extras.mealCents * people * serviceDays : 0;
  const total = base + transport + tickets + meals;
  return { people, serviceDays, base, transport, tickets, meals, total, perPerson: total / people, transportDaily, currency: 'USD' as const };
}
export function formatMoney(cents: number) { return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`; }
