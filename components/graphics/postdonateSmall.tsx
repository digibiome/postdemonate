const PostdonateSmall = ({ className, fill }: { className?: string; fill?: string }) => (
  <svg
    className={className}
    width="35"
    height="21"
    viewBox="0 0 35 21"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M19.996 21H14.2748C14.2748 18.5972 12.3538 16.6493 9.98397 16.6493C7.61418 16.6493 5.69311 18.5972 5.69311 21H0C0 15.4123 4.48718 10.8626 9.998 10.8626C15.5088 10.8626 19.996 15.4123 19.996 21Z"
      fill={fill || 'var(--color-brand-700)'}
    />
    <path
      d="M19.9959 21H14.2748C14.2888 9.42654 23.5717 0 34.9999 0V5.80095C26.7267 5.80095 19.9959 12.6256 19.9959 21.0142V21Z"
      fill={fill || 'var(--color-brand-500)'}
    />
    <defs>
      <linearGradient
        id="paint0_linear_4170_18741"
        x1="0"
        y1="15.9384"
        x2="19.996"
        y2="15.9384"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#00FFD4" />
        <stop offset="1" stopColor="var(--color-brand-300)" />
      </linearGradient>
      <linearGradient
        id="paint1_linear_4170_18741"
        x1="14.2888"
        y1="10.5071"
        x2="34.9999"
        y2="10.5071"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="var(--color-brand-300)" />
        <stop offset="1" stopColor="var(--color-brand-500)" />
      </linearGradient>
    </defs>
  </svg>
);
export default PostdonateSmall;
