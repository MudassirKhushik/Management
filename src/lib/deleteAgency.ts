// src/lib/deleteAgency.ts
//
// Permanently removes one agency: every database row, then its files.
// Server-only (uses the Supabase service key).

import { prisma } from "@/src/lib/prisma";
import { getSupabaseAdmin, MEDIA_BUCKET } from "@/src/lib/supabaseStorage";

export async function deleteAgencyRows(agencyId: string) {
  const where = { agencyId };
  // Children before parents. All or nothing: if any step fails, none of it happens.
  await prisma.$transaction([
    prisma.inquiry.deleteMany({ where }),
    prisma.package.deleteMany({ where }),
    prisma.media.deleteMany({ where }),
    prisma.payment.deleteMany({ where }),
    prisma.bankAccount.deleteMany({ where }),
    // Hotel / transport / flight / visa rows inside a booking cascade with it.
    prisma.packageBooking.deleteMany({ where }),
    prisma.hotelBooking.deleteMany({ where }),
    prisma.transportBooking.deleteMany({ where }),
    prisma.flightBooking.deleteMany({ where }),
    prisma.visaBooking.deleteMany({ where }),
    prisma.agentPayment.deleteMany({ where }),
    prisma.agent.deleteMany({ where }),
    prisma.quotation.deleteMany({ where }),
    prisma.umrahGroup.deleteMany({ where }), // its passengers go with it
    prisma.cancellation.deleteMany({ where }),
    prisma.documentUse.deleteMany({ where }),
    prisma.vendorPayment.deleteMany({ where }),
    prisma.vendor.deleteMany({ where }),
    prisma.agencySequence.deleteMany({ where }),
    prisma.subscriptionPayment.deleteMany({ where }),
    prisma.expense.deleteMany({ where }),
    prisma.user.deleteMany({ where }),
    prisma.agency.delete({ where: { id: agencyId } }),
  ]);
}

// Uploads live at "<agencyId>/<section>/<file>" (see api/media/upload).
export async function deleteAgencyFiles(agencyId: string): Promise<number> {
  const bucket = getSupabaseAdmin().storage.from(MEDIA_BUCKET);
  let removed = 0;

  for (const section of ["logo", "about", "carousel", "gallery", "package"]) {
    const folder = `${agencyId}/${section}`;
    const paths: string[] = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await bucket.list(folder, { limit: 100, offset });
      if (error) throw error;
      paths.push(...data.map((f) => `${folder}/${f.name}`));
      if (data.length < 100) break;
    }
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await bucket.remove(paths.slice(i, i + 100));
      if (error) throw error;
    }
    removed += paths.length;
  }
  return removed;
}
