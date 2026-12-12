import type { Prisma, PrismaClient } from "@prisma/client";
import type { ApplicationRepository } from "./application.repository";
import type { ListApplicationsQuery } from "./application.schemas";
import {
  APPLICATION_STATUSES,
  CLOSED_STATUSES,
  type ApplicationStatus,
} from "./application.types";

function buildWhere(userId: string, query: ListApplicationsQuery): Prisma.ApplicationWhereInput {
  const where: Prisma.ApplicationWhereInput = { userId };

  if (query.status?.length) {
    where.status = { in: query.status };
  }

  if (query.q) {
    where.OR = [
      { company: { contains: query.q, mode: "insensitive" } },
      { position: { contains: query.q, mode: "insensitive" } },
    ];
  }

  return where;
}

function buildOrderBy({ sort, order }: ListApplicationsQuery): Prisma.ApplicationOrderByWithRelationInput[] {
  // Optional dates go last in both directions, so "no deadline" never hides real deadlines
  let primary: Prisma.ApplicationOrderByWithRelationInput;
  switch (sort) {
    case "deadline":
      primary = { deadline: { sort: order, nulls: "last" } };
      break;
    case "appliedAt":
      primary = { appliedAt: { sort: order, nulls: "last" } };
      break;
    case "company":
      primary = { company: order };
      break;
    case "createdAt":
      primary = { createdAt: order };
      break;
    default:
      primary = { updatedAt: order };
  }

  // Tie-breaker keeps pagination stable
  return [primary, { id: "asc" }];
}

export function createPrismaApplicationRepository(prisma: PrismaClient): ApplicationRepository {
  return {
    create(userId, input) {
      return prisma.application.create({
        data: {
          ...input,
          userId,
          statusHistory: { create: { fromStatus: null, toStatus: input.status } },
        },
      });
    },

    findById(userId, id) {
      return prisma.application.findFirst({ where: { id, userId } });
    },

    async list(userId, query) {
      const where = buildWhere(userId, query);
      const [items, total] = await prisma.$transaction([
        prisma.application.findMany({
          where,
          orderBy: buildOrderBy(query),
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
        }),
        prisma.application.count({ where }),
      ]);
      return { items, total };
    },

    async update(userId, id, input) {
      // updateMany lets us filter by owner; it returns a count, not the row
      const { count } = await prisma.application.updateMany({ where: { id, userId }, data: input });
      if (count === 0) return null;
      return prisma.application.findUnique({ where: { id } });
    },

    async delete(userId, id) {
      const { count } = await prisma.application.deleteMany({ where: { id, userId } });
      return count > 0;
    },

    changeStatus(userId, id, status) {
      return prisma.$transaction(async (tx) => {
        const current = await tx.application.findFirst({
          where: { id, userId },
          select: { status: true },
        });
        if (!current) return null;
        if (current.status === status) return tx.application.findUnique({ where: { id } });

        return tx.application.update({
          where: { id },
          data: {
            status,
            statusHistory: { create: { fromStatus: current.status, toStatus: status } },
          },
        });
      });
    },

    async history(userId, id) {
      const owned = await prisma.application.findFirst({ where: { id, userId }, select: { id: true } });
      if (!owned) return null;
      return prisma.statusChange.findMany({
        where: { applicationId: id },
        orderBy: [{ changedAt: "asc" }, { id: "asc" }],
      });
    },

    async countByStatus(userId) {
      const groups = await prisma.application.groupBy({
        by: ["status"],
        where: { userId },
        _count: { _all: true },
      });

      const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0])) as Record<
        ApplicationStatus,
        number
      >;
      for (const group of groups) counts[group.status] = group._count._all;
      return counts;
    },

    upcomingDeadlines(userId, from, to, limit) {
      return prisma.application.findMany({
        where: {
          userId,
          deadline: { gte: from, lte: to },
          status: { notIn: [...CLOSED_STATUSES] },
        },
        orderBy: [{ deadline: "asc" }, { id: "asc" }],
        take: limit,
      });
    },
  };
}
