import { prisma } from "@/lib/prisma";

export async function logAudit(input: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: JSON.stringify(input.metadata ?? {}),
      },
    });
  } catch {
    // Audit logging must not break primary operation; swallow.
  }
}

export function getRestaurantId() {
  return "rest_olivera_demo";
}
