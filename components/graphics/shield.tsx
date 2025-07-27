export default function Shield({
  className,
  strokeWidth = 1.5,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      className={className}
      strokeWidth={strokeWidth}
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M6.75 9.56216L8.4375 11.2497L11.25 7.31216M9 2.03516C7.3018 3.64783 5.0402 4.53234 2.6985 4.49966C2.40063 5.40714 2.24923 6.35629 2.25 7.31141C2.25 11.5054 5.118 15.0289 9 16.0287C12.882 15.0297 15.75 11.5062 15.75 7.31216C15.75 6.32966 15.5925 5.38391 15.3015 4.49891H15.1875C12.7905 4.49891 10.6125 3.56291 9 2.03516Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
