// Maps an event's lifecycle status to a display badge (label + Tailwind classes).
export const STATUS_BADGE = {
  upcoming: { label: 'Not started', cls: 'bg-gray-100 text-gray-700' },
  live: { label: 'In progress', cls: 'bg-green-100 text-green-700' },
  ended: { label: 'Ended', cls: 'bg-purple-100 text-purple-700' },
}

// Unknown/missing status falls back to "Not started".
export function statusBadge(status) {
  return STATUS_BADGE[status] || STATUS_BADGE.upcoming
}
