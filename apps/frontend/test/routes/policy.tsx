/**
 * A page for the checks of the content policy (TD-075): no application page uses
 * the dialog yet. It is a route only in the build made by
 * `test/build-test-routes.ts`, never in the application build.
 */
import { ScrollArea } from '@base-ui/react/scroll-area';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../../app/shared/ui/alert-dialog';
import { Button } from '../../app/shared/ui/button';

export function meta() {
  return [{ title: 'Policy check' }];
}

export default function Policy() {
  return (
    <>
      <h1>Policy check</h1>
      <AlertDialog>
        <AlertDialogTrigger render={<Button />}>
          Open the dialog
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Check the policy</AlertDialogTitle>
            <AlertDialogDescription>
              Nothing happens either way.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {/*
           * Its viewport adds a `<style>` element, which needs the nonce. It is
           * in the dialog so that the browser is the one adding it.
           */}
          <ScrollArea.Root>
            <ScrollArea.Viewport data-testid="viewport">
              <p>Scrolled content</p>
            </ScrollArea.Viewport>
          </ScrollArea.Root>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
