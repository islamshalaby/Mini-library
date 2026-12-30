export function meta() {
  return [
    { title: 'Mini-library' },
    { name: 'description', content: 'A small library for borrowing books.' },
  ];
}

export default function Home() {
  return (
    <main className="p-4">
      <h1>Mini-library</h1>
      <p>A small library for borrowing books.</p>
    </main>
  );
}
