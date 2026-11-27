type Props = {
  title: string;
  text?: string;
};

export default function EmptyState({ title, text }: Props) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 py-16 text-center">
      <p className="text-lg font-medium">{title}</p>
      {text && <p className="mt-1 text-sm text-neutral-500">{text}</p>}
    </div>
  );
}
