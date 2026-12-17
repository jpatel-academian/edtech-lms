/** Circle with the user's initial. @param {{name: string, size?: 'sm'|'lg'}} props */
export default function Avatar({ name, size = 'sm' }) {
  const dims = size === 'lg' ? 'h-16 w-16 text-2xl' : 'h-10 w-10 text-base';
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700 ${dims}`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
