import { AlertCircle } from 'lucide-react';
import type { SetupIssue } from '../lib/dbErrors';

interface SetupBannerProps {
  issue: SetupIssue;
  onRetry?: () => void;
}

export function SetupBanner({ issue, onRetry }: SetupBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-[#1B5E8C]/20 bg-[#EAF3F8] p-5 text-[#12263A]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#1B5E8C]"
          aria-hidden="true"
        />
        <div className="space-y-1.5">
          <p className="font-heading text-base font-medium text-[#12263A]">
            {issue.visitorMessage}
          </p>
          <p className="text-sm text-[#4A5D70]">
            For the clinic owner: {issue.ownerMessage}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex min-h-[44px] items-center rounded-md border border-[#1B5E8C]/30 bg-white px-4 py-2 text-sm font-medium text-[#1B5E8C] transition-colors hover:bg-[#F8FBFD]"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
