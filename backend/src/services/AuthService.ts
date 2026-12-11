import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors/AppError';
import type { UserRepository, UserWithHash } from '../repositories/UserRepository';
import type { PublicUser } from '../types';

const TOKEN_TTL = '7d';
const BCRYPT_ROUNDS = 10;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const toPublic = ({ passwordHash: _hash, ...user }: UserWithHash): PublicUser => user;

export class AuthService {
  constructor(private readonly users: UserRepository, private readonly jwtSecret: string) {}

  async register(name: string, email: string, password: string): Promise<AuthResult> {
    if (this.users.findByEmail(email)) {
      throw AppError.conflict('This email is already registered');
    }
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    // Role is always 'user' here: admins are promoted server-side only.
    return this.issue(this.users.create(name, email, hash));
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = this.users.findByEmail(email);
    // Same message for unknown email and wrong password to avoid user enumeration.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw AppError.unauthorized('Invalid email or password');
    }
    return this.issue(user);
  }

  /** Resolves a bearer token to the current user (role is read fresh from the DB). */
  authenticate(token: string): PublicUser {
    let payload: jwt.JwtPayload | string;
    try {
      payload = jwt.verify(token, this.jwtSecret);
    } catch {
      throw AppError.unauthorized('Invalid or expired token');
    }
    const user = typeof payload === 'object' && payload.sub ? this.users.findById(Number(payload.sub)) : undefined;
    if (!user) throw AppError.unauthorized('Invalid or expired token');
    return toPublic(user);
  }

  private issue(user: UserWithHash): AuthResult {
    const token = jwt.sign({ sub: String(user.id) }, this.jwtSecret, { expiresIn: TOKEN_TTL });
    return { token, user: toPublic(user) };
  }
}
