"use client";

import { ErrorState } from "@/components/layout/ErrorState";

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ error, reset }: Props) {
  return (
    <div className="page">
      <main className="page-main">
        <div className="container">
          <ErrorState error={error} reset={reset} />
        </div>
      </main>
    </div>
  );
}
