import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { db } from "../config/db";

const acknowledgedValue = (value: unknown) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") return value === "1" || value.toLowerCase() === "true";
  return false;
};

export const getAlerts = async (_req: AuthRequest, res: Response) => {
  try {
    const [rows]: any = await db.execute(
      `SELECT id, type, severity, description, camera_id, timestamp,
              NULL as explanation,
              is_acknowledged
       FROM alerts
       ORDER BY timestamp DESC
       LIMIT 200`
    );

    const normalized = Array.isArray(rows)
      ? rows.map((row: any) => ({
          ...row,
          affected_entity: row.camera_id ? `CAM_${row.camera_id}` : "SYSTEM_CORE",
          is_acknowledged: acknowledgedValue(row.is_acknowledged),
        }))
      : [];

    res.json(normalized);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const acknowledgeAlert = async (req: AuthRequest, res: Response) => {
  try {
    const alertId = Number(req.params.id);
    if (!Number.isFinite(alertId)) {
      return res.status(400).json({ error: "Invalid alert id" });
    }

    const [result]: any = await db.execute(
      "UPDATE alerts SET is_acknowledged = 1 WHERE id = ?",
      [alertId]
    );

    if (!result?.affectedRows) {
      return res.status(404).json({ error: "Alert not found" });
    }

    res.json({ success: true, id: alertId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const acknowledgeAllAlerts = async (_req: AuthRequest, res: Response) => {
  try {
    const [result]: any = await db.execute("UPDATE alerts SET is_acknowledged = 1 WHERE is_acknowledged = 0");
    res.json({ success: true, updated: result?.affectedRows || 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const purgeAlerts = async (_req: AuthRequest, res: Response) => {
  try {
    const [result]: any = await db.execute("DELETE FROM alerts");
    res.json({ success: true, deleted: result?.affectedRows || 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
