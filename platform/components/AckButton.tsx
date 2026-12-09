"use client";
import { useState } from "react";
export function AckButton({ id, acked }: { id: number; acked: boolean }) {
  const [done, setDone] = useState(acked);
  if (done) return <span className="chip chip-muted">Đã xử lý</span>;
  return (
    <button className="btn btn-ghost !py-1 !px-3 text-sm" data-testid={`ack-${id}`}
      onClick={async () => {
        const r = await fetch(`/api/alerts/${id}/ack`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "ack", note: "Đã giao bảo trì kiểm tra" }) });
        if (r.ok) setDone(true);
      }}>Xác nhận</button>
  );
}
