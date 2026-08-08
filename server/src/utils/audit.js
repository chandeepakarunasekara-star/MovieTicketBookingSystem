import AuditLog from "../models/AuditLog.js";

export async function audit(req, action, entity, entityId, metadata = {}) {
  try {
    await AuditLog.create({
      actor: req.user?._id,
      action,
      entity,
      entityId,
      ip: req.ip,
      metadata
    });
  } catch {
    // Audit failures must not block the main workflow.
  }
}
