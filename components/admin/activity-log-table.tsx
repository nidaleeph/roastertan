import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

type Log = { id: string; action: string; entityType: string; entityId: string; details: any; createdAt: string; admin: { name: string; avatarUrl: string | null } };
type Props = { logs: Log[] };

export function ActivityLogTable({ logs }: Props) {
  return (
    <div className="space-y-2">
      {logs.map((log) => (
        <div key={log.id} className="flex items-start gap-3 p-3 border border-border rounded-xl">
          <Avatar name={log.admin.name} src={log.admin.avatarUrl} size="sm" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">{log.admin.name}</p>
              <Badge variant="info">{log.action}</Badge>
              <Badge variant="default">{log.entityType}</Badge>
            </div>
            <p className="text-xs text-muted mt-1">{formatDate(log.createdAt)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
