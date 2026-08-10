import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Download, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Feedback';
import { formatDateTime } from '@/lib/format';
import type { SubmitReportResult } from '@/types/api';

interface TrackingCodeReceiptProps {
  receipt: SubmitReportResult;
  onSubmitAnother: () => void;
}

/**
 * This screen exists because the tracking code is unrecoverable. The server
 * stores only a hash of it, so if the reporter loses it there is no reset
 * flow — the code has to be impossible to miss and easy to keep.
 */
export const TrackingCodeReceipt = ({ receipt, onSubmitAnother }: TrackingCodeReceiptProps) => {
  const [hasCopied, setHasCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(receipt.trackingCode);
      setHasCopied(true);
      window.setTimeout(() => setHasCopied(false), 2500);
    } catch {
      // Clipboard access can be denied; the code is on screen to type manually.
      setHasCopied(false);
    }
  };

  /** A plain-text receipt, generated in the browser — nothing extra is sent. */
  const downloadReceipt = () => {
    const contents = [
      'WhistleBS — report receipt',
      '='.repeat(46),
      '',
      `Tracking code : ${receipt.trackingCode}`,
      `Submitted     : ${formatDateTime(receipt.createdAt)}`,
      `Status        : ${receipt.status}`,
      `Attachments   : ${receipt.fileCount}`,
      '',
      'Keep this code safe. It is the only way to check the progress of your',
      'report, and it cannot be reissued if it is lost.',
      '',
      'Check your report at: /track',
      '',
    ].join('\n');

    const blob = new Blob([contents], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `whistlebs-receipt-${receipt.trackingCode}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-in mx-auto max-w-2xl">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-[var(--success-subtle)] text-[var(--success-text)]">
          <ShieldCheck aria-hidden className="size-7" />
        </span>
        <h1 className="text-3xl font-bold tracking-tight">Report received</h1>
        <p className="mt-2 text-[var(--text-secondary)]">
          Submitted {formatDateTime(receipt.createdAt)}
          {receipt.fileCount > 0 &&
            ` with ${receipt.fileCount} attachment${receipt.fileCount === 1 ? '' : 's'}`}
          .
        </p>
      </div>

      <Alert tone="warning" title="Save your tracking code now" className="mb-5">
        This code is shown once and cannot be recovered. Without it you will not be able to
        check the progress of your report.
      </Alert>

      <Card>
        <CardBody className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-[var(--text-secondary)]">
              Your tracking code
            </p>
            <p
              // Announced immediately: this is the one thing that must not be missed.
              role="status"
              className="select-all break-all rounded-[var(--radius-control)] border border-[var(--brand-border)] bg-[var(--brand-subtle)] px-4 py-4 text-center font-mono text-xl font-semibold tracking-wider text-[var(--brand)] sm:text-2xl"
            >
              {receipt.trackingCode}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant={hasCopied ? 'success' : 'primary'}
              onClick={() => void copy()}
              leftIcon={hasCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
              fullWidth
            >
              {hasCopied ? 'Copied' : 'Copy code'}
            </Button>
            <Button
              variant="secondary"
              onClick={downloadReceipt}
              leftIcon={<Download className="size-4" />}
              fullWidth
            >
              Download receipt
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className="mt-6 flex flex-col items-center gap-3 text-sm sm:flex-row sm:justify-center">
        <Link
          to="/track"
          className="font-medium text-[var(--brand)] underline underline-offset-4 hover:text-[var(--brand-hover)]"
        >
          Check this report's status
        </Link>
        <span aria-hidden className="hidden text-[var(--text-muted)] sm:inline">
          ·
        </span>
        <button
          type="button"
          onClick={onSubmitAnother}
          className="cursor-pointer font-medium text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
        >
          Submit another report
        </button>
      </div>
    </div>
  );
};
