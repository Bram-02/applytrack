import type { PrismaClient } from "@prisma/client";
import { EmailAlreadyExistsError, type UserRepository } from "./user.repository";

const userSelect = {
  id: true,
  email: true,
  name: true,
  passwordHash: true,
  createdAt: true,
} as const;

/** Prisma error code for a unique constraint violation. */
function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === "P2002";
}

export function createPrismaUserRepository(prisma: PrismaClient): UserRepository {
  return {
    findByEmail(email) {
      return prisma.user.findUnique({ where: { email }, select: userSelect });
    },

    findById(id) {
      return prisma.user.findUnique({ where: { id }, select: userSelect });
    },

    async create(input) {
      try {
        return await prisma.user.create({ data: input, select: userSelect });
      } catch (err) {
        // Two concurrent registrations with the same email: the database decides.
        if (isUniqueViolation(err)) throw new EmailAlreadyExistsError();
        throw err;
      }
    },
  };
}
