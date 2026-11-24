import React from "react";
import { Loader, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseUserAgent } from "@/lib/parse-useragent";

const SessionItem = (props: {
  deleting?: boolean;
  userAgent: string;
  date: string;
  expiresAt: string;
  isCurrent?: boolean;
  onRemove?: () => void;
}) => {
  const {
    userAgent,
    deleting,
    date,
    expiresAt,
    isCurrent = false,
    onRemove,
  } = props;

  const { os, browser, timeAgo, icon: Icon } = parseUserAgent(userAgent, date);

  const expiryLabel = expiresAt
    ? new Date(expiresAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="w-full flex items-center">
      <div
        className="shrink-0 mr-[16px] flex items-center justify-center
       w-[48px] h-[48px] rounded-full border border-[#eee]"
      >
        <Icon />
      </div>
      <div className="flex-1 flex items-center justify-between">
        <div className="flex-1">
          <h5 className="text-sm font-medium leading-tight">
            {os} / {browser}
          </h5>
          <div className="flex items-center mt-1.5">
            {isCurrent ? (
              <div
                className="bg-green-500/80 h-[20px] px-2 w-[81px]
              flex items-center justify-center text-xs text-white rounded-lg"
              >
                Active now
              </div>
            ) : (
              <span className="mr-[16px] text-[12px] text-muted-foreground font-normal">
                {timeAgo}
                {expiryLabel && ` · expires ${expiryLabel}`}
              </span>
            )}
          </div>
        </div>

        {!isCurrent && (
          <Button
            disabled={deleting}
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label="Revoke session"
            title="Revoke session"
          >
            {deleting ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 size="29px" />
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default SessionItem;