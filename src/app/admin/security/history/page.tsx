import AdminShell from '@/components/admin/AdminShell';
import SecurityMonitor from '@/components/admin/SecurityMonitor';

export default function Page(){
  return <AdminShell title="Verification History"><SecurityMonitor view="history"/></AdminShell>;
}
