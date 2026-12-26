'use client';
import { Brand, ErrorBox } from '@/ui/kit';
export default function WorkspaceError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="boot">
      <Brand href="/" />
      <ErrorBox
        message="This view couldn’t open. Try loading it again or return to your previous page."
        retry={reset}
      />
    </main>
  );
}
