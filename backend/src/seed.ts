/**
 * Seeds an admin, a demo user and a set of upcoming events.
 * Safe to run more than once: existing users/event codes are skipped.
 *   npm run seed
 */
import bcrypt from 'bcryptjs';
import { loadConfig } from './config';
import { createDatabase } from './db/database';
import { EventRepository } from './repositories/EventRepository';
import { UserRepository } from './repositories/UserRepository';
import type { EventInput } from './validation/schemas';

const db = createDatabase(loadConfig().databasePath);
const users = new UserRepository(db);
const events = new EventRepository(db);

const daysFromNow = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

async function seedUser(name: string, email: string, password: string, role: 'user' | 'admin') {
  if (users.findByEmail(email)) return console.log(`skip user ${email}`);
  users.create(name, email, await bcrypt.hash(password, 10), role);
  console.log(`created ${role} ${email} / ${password}`);
}

const demoEvents: EventInput[] = [
  { code: 'SUNBURN-JPR', name: 'Sunburn Arena ft. Martin Garrix', venue: 'Jaipur Exhibition Centre', category: 'concert', dateTime: daysFromNow(9, 19), ticketPrice: 2499, seatsAvailable: 400 },
  { code: 'REACTCONF-IN', name: 'React India Conf', venue: 'Bengaluru Tech Park', category: 'conference', dateTime: daysFromNow(16, 9), ticketPrice: 1200, seatsAvailable: 250 },
  { code: 'IPL-RRvMI', name: 'Rajasthan Royals vs Mumbai Indians', venue: 'Sawai Mansingh Stadium', category: 'sports', dateTime: daysFromNow(22, 19), ticketPrice: 850, seatsAvailable: 1200 },
  { code: 'MUGHAL-E-AZAM', name: 'Mughal-E-Azam: The Musical', venue: 'Jawahar Kala Kendra', category: 'theatre', dateTime: daysFromNow(12, 18), ticketPrice: 1500, seatsAvailable: 6 },
  { code: 'DEVFEST-CHD', name: 'DevFest Chandigarh', venue: 'Panjab University Auditorium', category: 'conference', dateTime: daysFromNow(5, 10), ticketPrice: 0, seatsAvailable: 300 },
  { code: 'COLDPLAY-AMD', name: 'Coldplay: Music of the Spheres', venue: 'Narendra Modi Stadium', category: 'concert', dateTime: daysFromNow(40, 18), ticketPrice: 4500, seatsAvailable: 0 },
  { code: 'STANDUP-ZAKIR', name: 'Stand-up Night with Zakir Khan', venue: 'Birla Auditorium', category: 'theatre', dateTime: daysFromNow(7, 20), ticketPrice: 999, seatsAvailable: 120 },
  { code: 'PKL-JPP', name: 'Pro Kabaddi: Jaipur Pink Panthers', venue: 'SMS Indoor Stadium', category: 'sports', dateTime: daysFromNow(3, 20), ticketPrice: 400, seatsAvailable: 80 },
];

(async () => {
  await seedUser('Admin', 'admin@ticketly.dev', 'Admin@123', 'admin');
  await seedUser('Demo User', 'user@ticketly.dev', 'User@123', 'user');
  for (const event of demoEvents) {
    if (events.findByCode(event.code)) console.log(`skip event ${event.code}`);
    else console.log(`created event ${events.create(event).code}`);
  }
  db.close();
})();
