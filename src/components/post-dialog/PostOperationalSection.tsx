import { memo } from "react";
import {
  BlockedFields,
  BlockedToggle,
  PrioritySelect,
} from "@/components/operational";
import type { OperationalPriority } from "@/lib/operational-priority";

interface Props {
  priority: OperationalPriority;
  isBlocked: boolean;
  blockedReason: string;
  nextAction: string;
  unblockExpectedAt: string; // "YYYY-MM-DD" ou ""
  onPriorityChange: (v: OperationalPriority) => void;
  onBlockedChange: (v: boolean) => void;
  onBlockedReasonChange: (v: string) => void;
  onNextActionChange: (v: string) => void;
  onUnblockAtChange: (v: string) => void;
  reasonError?: string | null;
  /** Foca automaticamente no motivo quando bloqueio acabou de ser ativado. */
  autoFocusReason?: boolean;
}

function PostOperationalSectionBase({
  priority,
  isBlocked,
  blockedReason,
  nextAction,
  unblockExpectedAt,
  onPriorityChange,
  onBlockedChange,
  onBlockedReasonChange,
  onNextActionChange,
  onUnblockAtChange,
  reasonError,
  autoFocusReason,
}: Props) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <PrioritySelect value={priority} onChange={onPriorityChange} />
        <BlockedToggle value={isBlocked} onChange={onBlockedChange} />
      </div>
      {isBlocked && (
        <BlockedFields
          reason={blockedReason}
          nextAction={nextAction}
          unblockAt={unblockExpectedAt}
          onReasonChange={onBlockedReasonChange}
          onNextActionChange={onNextActionChange}
          onUnblockAtChange={onUnblockAtChange}
          reasonError={reasonError}
          autoFocusReason={autoFocusReason}
        />
      )}
    </div>
  );
}

export const PostOperationalSection = memo(PostOperationalSectionBase);
