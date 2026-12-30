// src/lib/agentInput.ts
import { prisma } from "@/src/lib/prisma";
import { BadRequestError, num, str } from "@/src/lib/validation";

function readTerms(body: Record<string, unknown>) {
  const type = str(body.commissionType);
  const value = num(body.commissionValue, "Commission", { max: type === "percent" ? 100 : 999_999_999 });
  if (value === 0) return { commissionType: null, commissionValue: 0 };
  if (type !== "percent" && type !== "fixed") throw new BadRequestError("Choose percent or fixed amount for the commission.");
  return { commissionType: type, commissionValue: value };
}

export function readAgent(body: Record<string, unknown>) {
  const name = str(body.name).slice(0, 120);
  if (!name) throw new BadRequestError("Agent name is required.");
  return { name, phone: str(body.phone).slice(0, 40) || null, isActive: body.isActive !== false, ...readTerms(body) };
}

// The agent and commission of a booking. A form that does not send them (an old
// open tab) changes nothing.
export async function readBookingAgent(agencyId: string, body: Record<string, unknown>) {
  if (body.agentId === undefined) return {};
  const agentId = str(body.agentId);
  if (!agentId) return { agentId: null, commissionType: null, commissionValue: 0 };
  if (!(await prisma.agent.count({ where: { id: agentId, agencyId } }))) throw new BadRequestError("The selected agent is not valid.");
  return { agentId, ...readTerms(body) };
}
