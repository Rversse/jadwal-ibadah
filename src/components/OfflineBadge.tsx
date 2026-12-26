type OfflineBadgeProps = { visible: boolean };
export default function OfflineBadge({ visible }: OfflineBadgeProps) {
  if (!visible) return null;
  return <div className="offline-badge" role="status" aria-live="polite"><span className="offline-badge-dot" aria-hidden="true"/>Mode offline · jadwal dari cache</div>;
}
