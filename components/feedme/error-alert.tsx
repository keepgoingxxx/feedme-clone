import { CircleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ConvertErrorCode } from "@/lib/convert/errors";
import { errorMessage } from "@/lib/convert/messages";

export function ErrorAlert({
  code,
  status,
  onRetry,
}: {
  code: ConvertErrorCode;
  status?: number;
  onRetry: () => void;
}) {
  const { title, description } = errorMessage(code, status);
  return (
    <Alert variant="destructive" className="mx-auto max-w-xl">
      <CircleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {description}
        <div className="mt-2">
          <Button variant="outline" size="sm" onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
