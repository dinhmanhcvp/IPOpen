"use client";
import { useState } from "react";

export function ResetButton() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  return (
    <button className="btn btn-ghost" data-testid="reset" disabled={state === "busy"}
      onClick={async () => {
        if (!confirm("Đặt lại toàn bộ dữ liệu mô phỏng về trạng thái ban đầu?")) return;
        setState("busy");
        await fetch("/api/reset", { method: "POST" });
        setState("done");
        location.reload();
      }}>
      {state === "busy" ? "Đang đặt lại…" : "↺ Đặt lại dữ liệu demo"}
    </button>
  );
}
