export default function Stars({
  rating,
  className = "",
}: {
  rating: number;
  className?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <span
      className={`inline-flex gap-0.5 text-base leading-none ${className}`}
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
      title={`${rating.toFixed(1)} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <span
          key={value}
          aria-hidden
          className={value <= rounded ? "text-amber-400" : "text-gray-300 dark:text-neutral-700"}
        >
          ★
        </span>
      ))}
    </span>
  );
}
