/**
 * A page that fails on purpose, for the error-page checks. It is a route only in
 * the build made by `test/build-test-routes.ts`, never in the application build.
 */
import { Suspense } from 'react';
import { Await, useLoaderData, useParams } from 'react-router';

const SENTINEL = 'SENTINEL_FAILURE';

export function meta() {
  return [{ title: 'Failure check' }];
}

/** `loader` fails before the response starts; `late` fails after it. */
export function loader({ params }: { params: { kind?: string } }) {
  if (params.kind === 'loader') {
    throw new Error(SENTINEL);
  }
  if (params.kind !== 'late') {
    return { late: null };
  }
  return {
    late: new Promise<string>((_resolve, reject) => {
      setTimeout(() => reject(new Error(SENTINEL)), 200);
    }),
  };
}

export default function Failure() {
  const { kind } = useParams();
  const { late } = useLoaderData<typeof loader>();
  if (kind === 'render') {
    throw new Error(SENTINEL);
  }

  return (
    <>
      <h1>Failure check</h1>
      <Suspense fallback={<p>waiting for the late part</p>}>
        <Await resolve={late}>{(value) => <p>{value}</p>}</Await>
      </Suspense>
    </>
  );
}
