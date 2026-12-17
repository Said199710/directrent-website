import AdminShell from '@/components/admin/AdminShell';
import SecurityMonitor from '@/components/admin/SecurityMonitor';

export default function Page(){
  return <AdminShell title="Security Incidents"><SecurityMonitor view="incidents"/></AdminShell>;
}
