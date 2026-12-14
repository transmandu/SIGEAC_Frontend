"use client";

import { ContentLoader } from "@/components/misc/ContentLoader";

const LoadingPage = ({
  title,
  label,
  compact = false,
  className,
}: {
  title?: string;
  label?: string;
  compact?: boolean;
  className?: string;
} = {}) => {
  return (
    <ContentLoader
      title={title}
      label={label}
      compact={compact}
      className={className}
    />
  );
};

export default LoadingPage;
