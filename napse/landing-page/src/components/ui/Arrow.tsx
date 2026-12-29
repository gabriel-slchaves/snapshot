export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg className={diagonal ? 'arrow-icon arrow-icon-diagonal' : 'arrow-icon'} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 10h13M10 4l6 6-6 6" />
    </svg>
  );
}
