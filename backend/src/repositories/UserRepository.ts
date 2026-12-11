import type Database from 'better-sqlite3';
import type { PublicUser, Role } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

export interface UserWithHash extends PublicUser {
  passwordHash: string;
}

const toUser = (row: UserRow): UserWithHash => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role,
  passwordHash: row.password_hash,
});

export class UserRepository {
  constructor(private readonly db: Database.Database) {}

  findByEmail(email: string): UserWithHash | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    return row && toUser(row);
  }

  findById(id: number): UserWithHash | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row && toUser(row);
  }

  create(name: string, email: string, passwordHash: string, role: Role = 'user'): UserWithHash {
    const info = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, role);
    return this.findById(Number(info.lastInsertRowid))!;
  }
}
