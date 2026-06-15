// Consistent surface container. `padded` toggles default padding.
export default function Card({ as: Tag = 'div', padded = true, className = '', children, ...props }) {
  const cls = [
    'bg-white rounded-xl shadow-md border border-gray-100',
    padded ? 'p-6' : '',
    className,
  ].join(' ')
  return (
    <Tag className={cls} {...props}>
      {children}
    </Tag>
  )
}
