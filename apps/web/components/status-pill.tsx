type StatusPillProps = {
  value: string;
};

export function StatusPill({ value }: StatusPillProps) {
  return <span className={`status-pill ${value.toLowerCase()}`}>{value}</span>;
}
