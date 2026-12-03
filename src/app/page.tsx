import { MuseumHome } from '@/components/MuseumHome';
import { getAuditSnapshot } from '@/lib/audit-service';
import { getAllExhibits } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [exhibits, audit] = await Promise.all([getAllExhibits(), getAuditSnapshot()]);
  return <MuseumHome initialExhibits={exhibits} initialAudit={audit} />;
}
